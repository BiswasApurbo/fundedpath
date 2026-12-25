import { DAY, deadlineInstant, formatDate } from "./deadline";
import type { AppState, DocKind, VaultDoc } from "./state-schema";
import type { Scholarship } from "./types";

export const KIND_LABEL: Record<DocKind, string> = {
  transcript: "Transcript", certificate: "Degree certificate", passport: "Passport", photo: "Photo", cv: "CV", statement: "Statement or motivation letter", proposal: "Research or study plan",
  english: "English test result", moi: "MOI certificate", reference: "Recommendation letter", work: "Proof of work", medical: "Medical certificate", financial: "Financial proof", form: "Application form", other: "Other",
};
/** Written for one programme, so a copy made for another one never counts. */
const SPECIFIC = new Set<DocKind>(["statement", "proposal", "reference", "form", "other"]);

export interface Requirement { text: string; needs: DocKind[][]; specific: boolean; optional: boolean; count: number; contacts: boolean; check: string }
/** Reads one line of a programme's document list. Each entry in `needs` must be met by any one of its kinds. */
export function readRequirement(text: string): Requirement {
  const t = text.toLowerCase(), needs: DocKind[][] = [];
  const has = (re: RegExp) => re.test(t);
  const contacts = has(/contact details|contacts? of/) && has(/refer/);
  const reference = !contacts && has(/\breferences?\b|recommendation|letters? of reference/);
  if (reference) needs.push(["reference"]);
  else if (!contacts) {
    if (has(/statement|motivation|essay|personal letter/) && !has(/supervisor statement|bank statement/)) needs.push(["statement"]);
    if (has(/proposal|(study|research) plan|plan of study/)) needs.push(["proposal"]);
    if (has(/transcript|mark ?sheet/)) needs.push(["transcript"]);
    if (has(/diploma|degree certificate|\bdegrees? (?:cert|award)/)) needs.push(["certificate"]);
    if (has(/\bmoi\b|medium of instruction/)) needs.push(["moi"]);
    else if (has(/english|language (?:proficiency|certificate)|ielts|toefl/)) needs.push(has(/test|ielts|toefl/) ? ["english"] : ["english", "moi"]);
    if (has(/passport|citizenship|national id/)) needs.push(["passport"]);
    if (has(/\bcv\b|résumé|resume|curriculum/)) needs.push(["cv"]);
    if (has(/medical|physical exam|health cert/)) needs.push(["medical"]);
    if (has(/proof of work|work (?:and|experience)|employment/)) needs.push(["work"]);
    if (has(/bank statement|financial proof|proof of funds/)) needs.push(["financial"]);
    if (has(/photo(?:graph)?s?\b/)) needs.push(["photo"]);
    if (!needs.length) needs.push([has(/form|application/) ? "form" : "other"]);
  }
  const number = /(?:^|\D)(\d)\s+(?:academic |signed )?(?:recommendation|reference|letters?|referees?)/.exec(t);
  const check = has(/notari[sz]ed|attested|legali[sz]ed/) ? "The copy must be notarised or attested. Check yours." : has(/template/) ? "It must be on the programme's own template." : "";
  return { text, needs, contacts, count: number ? Number(number[1]) : 1, optional: has(/if available|optional|if the .* asks/), check, specific: Boolean(check) || needs.some((n) => n.some((k) => SPECIFIC.has(k))) };
}

export type ItemStatus = "ready" | "ticked" | "expired" | "missing" | "optional";
export interface ChecklistItem { text: string; status: ItemStatus; note: string; docs: VaultDoc[]; kinds: DocKind[] }
export const isDone = (i: ChecklistItem) => i.status === "ready" || i.status === "ticked";

/** The programme's document list, ticked from the vault where a stored document really covers it. */
export function checklist(s: Scholarship, state: Pick<AppState, "vault" | "docs"> & { profile: Pick<AppState["profile"], "referees"> }, now: Date): ChecklistItem[] {
  const manual = state.docs[s.id] ?? [];
  const until = Math.max(now.getTime(), deadlineInstant(s)?.at.getTime() ?? 0);
  return s.documents.map((text) => {
    const r = readRequirement(text), kinds = r.needs.flat();
    const hand = manual.includes(text);
    const done = (status: ItemStatus, note: string, docs: VaultDoc[] = []): ChecklistItem => ({ text, status, note, docs, kinds });
    if (r.contacts) {
      const have = state.profile.referees.filter((x) => x.name && x.email).length;
      if (have >= r.count) return done("ready", `${have} referees with an email address in your profile`);
      return hand ? done("ticked", "Ticked by you") : done("missing", `${have} of ${r.count} referees with an email address in your profile`);
    }
    const used: VaultDoc[] = [], expired: VaultDoc[] = [];
    let covered = true;
    for (const any of r.needs) {
      const fits = state.vault.filter((d) => any.includes(d.kind) && (!r.specific || d.forIds.includes(s.id)));
      const valid = fits.filter((d) => !d.expiresOn || Date.parse(`${d.expiresOn}T23:59:59Z`) >= until);
      if (valid.length >= r.count) used.push(...valid.slice(0, r.count));
      else { covered = false; expired.push(...fits.filter((d) => !valid.includes(d))); }
    }
    if (covered) return done("ready", [`In your vault: ${used.map((d) => d.name).join(", ")}`, r.check].filter(Boolean).join(". "), used);
    if (hand) return done("ticked", "Ticked by you");
    if (expired.length) return done("expired", `${expired[0].name} expires on ${formatDate(expired[0].expiresOn)}, before the deadline`, expired);
    const unlinked = r.specific ? state.vault.filter((d) => kinds.includes(d.kind)) : [];
    const hint = unlinked.length ? `You have a ${KIND_LABEL[unlinked[0].kind].toLowerCase()} in your vault. Link it to this scholarship if it was made for it.` : "";
    return done(r.optional ? "optional" : "missing", [hint, r.check].filter(Boolean).join(" ") || (r.optional ? "Optional" : ""));
  });
}

export type Expiry = { state: "none" | "ok" | "soon" | "expired"; days: number | null; text: string };
export function expiry(d: Pick<VaultDoc, "expiresOn">, now: Date): Expiry {
  const at = d.expiresOn ? Date.parse(`${d.expiresOn}T23:59:59Z`) : NaN;
  if (Number.isNaN(at)) return { state: "none", days: null, text: "No expiry date" };
  const days = Math.floor((at - now.getTime()) / DAY);
  if (days < 0) return { state: "expired", days, text: `Expired on ${formatDate(d.expiresOn)}` };
  return { state: days <= 90 ? "soon" : "ok", days, text: `${days <= 90 ? `Expires in ${days} ${days === 1 ? "day" : "days"}, on` : "Valid until"} ${formatDate(d.expiresOn)}` };
}

export const MAX_FILE = 10 * 1024 * 1024;
export const formatSize = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
/** General advice about a file. Portal limits differ and are not verified here. */
export function fileAdvice(f: { name: string; size: number; type: string }): string[] {
  const out: string[] = [], pdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name), image = /^image\/(jpeg|png)$/.test(f.type);
  if (!pdf && !image) out.push("Most portals ask for PDF. Export this file as PDF before you upload it.");
  if (image) out.push("This is an image. Portals usually want documents as PDF and only the photo as JPG or PNG.");
  if (f.size > 2 * 1024 * 1024) out.push(`${formatSize(f.size)} is large. Some portals limit files to a few MB, so keep a smaller copy too.`);
  if (/[^\w.\- ()]/.test(f.name)) out.push("The file name has special characters. Plain letters and numbers are safer.");
  return out;
}
