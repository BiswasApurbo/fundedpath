import { DAY, formatDate } from "./deadline";
import { DOMAINS, tagLabel } from "./domains";
import { ieltsOverall, type Profile } from "./profile";
import { matchProfessor } from "./professor-match";
import type { AppState } from "./store";
import type { Professor, Scholarship } from "./types";

export const MAIL_TEMPLATES = {
  "first-contact": { label: "Supervisor: first contact", needs: ["professor"] },
  "follow-up": { label: "Supervisor: follow-up", needs: ["professor"] },
  "thank-you": { label: "Supervisor: thank you", needs: ["professor"] },
  admission: { label: "Admission office question", needs: ["scholarship"] },
  referee: { label: "Referee request", needs: ["scholarship", "referee"] },
  "referee-reminder": { label: "Referee reminder", needs: ["scholarship", "referee"] },
  moi: { label: "MOI certificate request", needs: [] },
  "fee-waiver": { label: "Fee waiver request", needs: ["scholarship"] },
} as const satisfies Record<string, { label: string; needs: readonly ("professor" | "scholarship" | "referee")[] }>;
export type MailKind = keyof typeof MAIL_TEMPLATES;
export interface MailContext { professor?: Professor | null; scholarship?: Scholarship | null; referee?: Profile["referees"][number] | null; emailedOn?: string; due?: string }
export interface Draft { to: string; subject: string; body: string }
export type MailResult = { ok: true; draft: Draft } | { ok: false; missing: string[] };

export const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;
const clean = (s: string) => s.replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");
const plainName = (n: string) => n.replace(/^\[Demo\]\s*/, "").replace(/^(Dr|Prof|Professor)\.?\s+/i, "");
const list = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x[x.length - 1]}`);
const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
/** "Trained a model" reads as "I trained a model". Other openings stay as written. */
const firstPerson = (s: string) => (/^([A-Z][a-z]+ed|Built|Made|Wrote|Ran|Led|Taught)\b/.test(s) ? `I ${lower(s)}` : s);
const levelName = (l: string) => (l === "PhD" ? "PhD" : "Master's");
const interests = (p: Profile) => {
  const subs = DOMAINS.flatMap((d) => d.subs).filter((s) => p.subfields.includes(s.id)).slice(0, 3).map((s) => s.label);
  return list((subs.length ? subs : p.domain ? [tagLabel(p.domain)] : []).map(lower));
};
const signOff = (p: Profile) => `Kind regards,\n${[clean(p.name), p.email, p.phone].filter(Boolean).join("\n")}`;
const degreeLine = (p: Profile) => {
  const e = p.education.find((x) => x.degree && x.institution);
  return e ? `${e.end ? "I completed" : "I am studying for"} my ${clean(e.degree)} at ${clean(e.institution)}` : "";
};

function firstContact(p: Profile, prof: Professor, s: Scholarship | null | undefined, now: Date): Draft {
  const m = matchProfessor(p, prof, now);
  const paper = m.bestPaper!;
  const onTopic = m.reasons[1].points > 0 || m.relation === "exact";
  const level = s?.degreeLevel ?? p.degreeTarget;
  const proj = p.projects.find((x) => /\d/.test(x.result) && x.title) ?? p.projects.find((x) => x.title);
  const pub = p.publications.find((x) => x.title);
  const work: string[] = [];
  if (proj) {
    const did = clean(proj.description), res = clean(proj.result);
    work.push(`One project I would like to mention is “${clean(proj.title)}”.${did && wordCount(did) <= 28 ? ` ${firstPerson(did)}.` : ""}${res && wordCount(res) <= 20 ? ` The result: ${lower(res)}.` : ""}`);
  } else if (pub) work.push(`My publication “${clean(pub.title)}” is the closest example of my work so far.`);

  const intro = `My name is ${clean(p.name)}. ${degreeLine(p)}, and I am looking for a supervisor for ${level === "PhD" ? "PhD" : "Master's"} study.`;
  const why = `I am writing because of your recent paper, “${paper.title.trim().replace(/\.$/, "")}” (${paper.year}). ${onTopic ? `It is close to my own interests, which are ${interests(p)}.` : `My own interests are ${interests(p)}, and I would like to learn how they could connect to your work.`}`;
  const ask = "May I ask whether you expect to take new students for the coming intake, and whether my background could suit your group?";
  const close = "Thank you for your time.";
  const paras: Record<"intro" | "why" | "work" | "plan" | "ask", string[]> = { intro: [intro], why: [why], work, plan: [], ask: [ask] };
  const build = () => [`Dear Professor ${plainName(prof.name)},`, paras.intro.join(" "), paras.why.join(" "), paras.work.join(" "), paras.plan.join(" "), [...paras.ask, close].join(" "), signOff(p)].filter(Boolean).join("\n\n");

  // Facts first, then neutral sentences that claim nothing, until the body is 180 to 220 words.
  const optional: [keyof typeof paras, string][] = [];
  if (s) optional.push(["plan", `I plan to apply for the ${clean(s.name.replace(/^\[Demo\]\s*/, ""))}${s.deadlineDate ? `, which closes on ${formatDate(s.deadlineDate)}` : ""}.`]);
  if (p.skills.length) optional.push(["work", `The tools and skills I use most are ${list(p.skills.slice(0, 4))}.`]);
  if (proj && pub) optional.push(["work", `I have also written “${clean(pub.title)}”${pub.year ? ` (${clean(pub.year)})` : ""}.`]);
  if (p.cgpa !== null && p.cgpa <= p.cgpaScale) optional.push(["intro", `My CGPA is ${p.cgpa} out of ${p.cgpaScale}.`]);
  optional.push(
    ["ask", "I can send my CV, transcript and a short research statement if they would be useful."],
    ["why", "I would be glad to hear which open questions from this work matter most to your group now."],
    ["ask", "If you are not taking students, a suggestion of a colleague working on related questions would also help me."],
    ["plan", "I would like to be sure that my interests fit your current projects before I prepare a full application."],
    ["ask", "If a short call is easier for you than email, I can adjust to your time zone."],
    ["plan", "I am happy to read any further papers or to complete a small task that you use when considering new students."],
    ["ask", "I understand that you receive many messages like this one, so a brief reply is more than enough."],
    ["why", "If there is a preparatory topic or method you expect new students to know, I would be grateful to hear about it."],
  );
  for (const [k, t] of optional) {
    if (wordCount(build()) >= 185) break;
    if (wordCount(build()) + wordCount(t) <= 220) paras[k].push(t);
  }
  return { to: prof.email ?? "", subject: `Prospective ${levelName(level)} student: ${interests(p)}`, body: build() };
}

export function renderMail(kind: MailKind, p: Profile, c: MailContext, now: Date): MailResult {
  const { professor: prof, scholarship: s, referee: r } = c;
  const missing: string[] = [];
  const need = (ok: unknown, what: string) => { if (!ok) missing.push(what); };
  need(clean(p.name), "your name");
  for (const n of MAIL_TEMPLATES[kind].needs) need(c[n] && (n !== "referee" || r?.name), n === "referee" ? "a referee with a name (add one in your profile)" : `a ${n}`);
  if (kind === "first-contact") {
    need(degreeLine(p), "a degree and institution in Education"); need(interests(p), "your domain or sub-fields"); need(s || p.degreeTarget, "your degree target");
    need(p.projects.some((x) => x.title) || p.publications.some((x) => x.title), "at least one project or publication");
    if (prof) need(prof.papers.length, "a recent paper on this professor's record");
  }
  if (kind === "moi" || kind === "referee") need(degreeLine(p), "a degree and institution in Education");
  if ((kind === "referee" || kind === "referee-reminder") && s) need(s.deadlineDate || c.due, "a verified deadline on this scholarship");
  if (missing.length) return { ok: false, missing };

  const bye = signOff(p), me = clean(p.name);
  const sName = s ? clean(s.name.replace(/^\[Demo\]\s*/, "")) : "";
  const mail = (to: string, subject: string, ...paras: string[]): MailResult => ({ ok: true, draft: { to, subject, body: [...paras.filter(Boolean), bye].join("\n\n") } });
  switch (kind) {
    case "first-contact": return { ok: true, draft: firstContact(p, prof!, s, now) };
    case "follow-up": {
      const when = c.emailedOn ? ` on ${formatDate(c.emailedOn)}` : "";
      return mail(prof!.email ?? "", `Following up: prospective student, ${me}`, `Dear Professor ${plainName(prof!.name)},`,
        `I wrote to you${when} about the possibility of joining your group${interests(p) ? ` to work on ${interests(p)}` : ""}. I know you receive many messages, so I am following up once in case mine was missed.`,
        `Are you expecting to take new students for the coming intake?${s?.deadlineDate ? ` I am asking now because the ${sName} closes on ${formatDate(s.deadlineDate)}.` : ""} If not, I will understand, and I will not write again about this intake.`, "Thank you for your time.");
    }
    case "thank-you": return mail(prof!.email ?? "", `Thank you, ${me}`, `Dear Professor ${plainName(prof!.name)},`, "Thank you for your reply. I appreciate the time you took to answer.", `I will follow your advice as I prepare my application${sName ? ` for the ${sName}` : ""}. Please let me know if you would like any documents from me in the meantime.`);
    case "admission": {
      const q: string[] = [];
      if (s!.deadlineDate === null) q.push("What is the application deadline for the next intake?");
      if (p.moiAvailable && s!.moiAccepted !== "yes" && s!.moiAccepted !== "no") q.push("Do you accept a Medium of Instruction certificate from my university as proof of English?");
      else if (s!.ieltsOverall === null && !s!.noRequirement.includes("english")) q.push("What is the minimum English test score, overall and for each module?");
      if (s!.scoreAfterDeadline === null && !s!.noRequirement.includes("english")) q.push("May I send my English score after the application deadline?");
      if (s!.cgpaMin === null && !s!.noRequirement.includes("cgpa") && p.cgpa !== null && p.cgpa <= p.cgpaScale) q.push(`Is there a minimum grade, and how would you convert a CGPA of ${p.cgpa} out of ${p.cgpaScale}?`);
      if (s!.feeType === null) q.push("Is there an application fee?");
      if (p.needsSpouseSupport && s!.spouseSupport === null) q.push("Is there any support for a spouse or dependents?");
      if (!q.length) q.push("Could you confirm that the requirements on your official page are current for the next intake?");
      return mail("", `Question about the ${sName}`, "Dear Admission Office,", `I am preparing an application for the ${sName}${p.citizenship ? ` as a citizen of ${p.citizenship}` : ""}. I could not find clear answers to these questions on the official page:`, q.slice(0, 5).map((x, i) => `${i + 1}. ${x}`).join("\n"), "If this is already published, a link would be enough. Thank you for your help.");
    }
    case "referee": return mail(r!.email, `Request for a recommendation letter: ${sName}`, `Dear ${clean(r!.name)},`,
      `I hope you are well. I am applying for the ${sName}, and I would be grateful if you could write a recommendation letter for me.${r!.relation ? ` I am asking you because you know me as my ${lower(clean(r!.relation))}.` : ""}`,
      `The application closes on ${formatDate(s!.deadlineDate!)}.${s!.refereesWhen ? ` The programme says: “${clean(s!.refereesWhen)}.”` : ""} The official page is ${s!.sourceUrl}`,
      "I can send my CV, transcript and a short summary of the work I did with you. If you are too busy or would prefer not to, please tell me and I will ask someone else.", "Thank you for considering it.");
    case "referee-reminder": return mail(r!.email, `Reminder: recommendation letter for the ${sName}`, `Dear ${clean(r!.name)},`,
      `Thank you again for supporting my application for the ${sName}. This is a short reminder that ${c.due ? `I hope to have the letter submitted by ${formatDate(c.due)}` : `the application closes on ${formatDate(s!.deadlineDate!)}`}.`,
      `If the letter has already been sent, please ignore this message.${s!.refereesWhen ? ` For reference, the programme says: “${clean(s!.refereesWhen)}.”` : ""} I can resend my CV, transcript or the instructions if that helps.`, "Thank you for your time.");
    case "moi": {
      const e = p.education.find((x) => x.degree && x.institution)!;
      return mail("", `Request for a Medium of Instruction certificate: ${me}`, "Dear Registrar,", `I request a Medium of Instruction (MOI) certificate for my ${clean(e.degree)} at ${clean(e.institution)}. I need it as proof of English for ${s ? `my application to the ${sName}` : "applications to universities abroad"}.`,
        "Please state that the programme was taught and examined in English, if that is the case, and include the official letterhead, signature and seal.", "Could you tell me the fee, the documents you need from me, and how long it takes? I can send my student details on request.");
    }
    case "fee-waiver": {
      const fee = s!.feeAmount !== null && s!.feeCurrency ? ` of ${s!.feeCurrency} ${s!.feeAmount}` : "";
      return mail("", `Application fee waiver request: ${sName}`, "Dear Admission Office,", `I am preparing an application for the ${sName}${p.citizenship ? ` from ${p.citizenship}` : ""}. I would like to ask whether the application fee${fee}, if one applies, can be waived for me.`,
        "The fee is difficult for me to pay. If you need evidence of financial need, please tell me which documents you accept.", "Thank you for considering my request.");
    }
  }
}

const COMMON = new Set("I Dear Professor Dr CV MOI PhD MSc BSc CGPA IELTS TOEFL Master's Master Masters Bachelor's Bachelor Medium Instruction Admission Office Registrar English Kind Regards Thank May My One The It If Are Please Could January February March April June July August September October November December Jan Feb Mar Apr Jun Jul Aug Sep Oct Nov Dec".split(" "));
const CLAIMS = /\b(awards?|awarded|won|winner|medal|prize|first[- ]class|top \d+ ?%|patents?|internship|scholar|led|founded|published|publications?|journal|conference|fluent|certified|years of experience|honou?rs|distinction|valedictorian|ranked)\b/gi;

/** Statements about the writer that their profile does not support. A reading aid: it cannot judge meaning. */
export function flagClaims(body: string, p: Profile, c: MailContext): { sentence: string; why: string }[] {
  const overall = ieltsOverall(p.ielts);
  const context = JSON.stringify([c.professor ?? "", c.scholarship ?? "", c.referee ?? "", c.scholarship?.deadlineDate ? formatDate(c.scholarship.deadlineDate) : "", c.emailedOn ? formatDate(c.emailedOn) : "", c.due ? formatDate(c.due) : ""]).toLowerCase();
  const mine = `${JSON.stringify(p)} ${overall?.toFixed(1) ?? ""} ${p.subfields.map(tagLabel).join(" ")} ${tagLabel(p.domain)}`.toLowerCase();
  const inText = (t: string, hay: string) => new RegExp(`(^|[^a-z0-9.])${t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`).test(hay);
  const out: { sentence: string; why: string }[] = [];
  const main = body.split(/\n\nKind regards,/)[0];
  for (const sentence of main.split(/(?<=[.!?])\s+(?=[“"A-Z0-9])|\n+/).map((x) => x.trim()).filter(Boolean)) {
    if (!/\b(I|I'm|I've|my|me)\b/i.test(sentence) || /\?$/.test(sentence)) continue;
    const why: string[] = [];
    for (const n of sentence.match(/\d+(?:[.,]\d+)*/g) ?? []) if (!inText(n, mine) && !inText(n, context)) why.push(`the number ${n}`);
    for (const m of sentence.match(CLAIMS) ?? []) {
      const known = /^publi/i.test(m) ? p.publications.length > 0 : inText(m, mine) || inText(m, context);
      if (!known) why.push(`“${m}”`);
    }
    const tokens = sentence.split(/\s+/).slice(1).map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+#]+$/gu, "").replace(/['’]s$/, ""));
    for (const w of tokens) if (/\p{Lu}/u.test(w) && !COMMON.has(w) && !inText(w, mine) && !inText(w, context)) why.push(`“${w}”`);
    if (why.length) out.push({ sentence, why: `Not in your profile: ${[...new Set(why)].join(", ")}` });
  }
  return out;
}

export function mailWarnings(kind: MailKind, prof: Professor | null | undefined, profs: Professor[], scholarships: Scholarship[], outreach: AppState["outreach"], now: Date): string[] {
  if (!prof || !["first-contact", "follow-up"].includes(kind)) return [];
  const out: string[] = [];
  const contacted = (id: string) => ["emailed", "replied-positive", "no-reply"].includes(outreach[id]?.status ?? "");
  const others = profs.filter((x) => x.id !== prof.id && x.university === prof.university && (contacted(x.id) || outreach[x.id]?.status === "drafted"));
  if (others.length && kind === "first-contact") {
    const rules = scholarships.filter((s) => s.university === prof.university);
    const strict = rules.find((s) => s.oneSupervisorOnly === true);
    const names = others.map((o) => o.name).join(", ");
    if (strict) out.push(`${strict.name} allows contact with one supervisor only, and you already chose ${names}. Do not send this unless that professor has declined.`);
    else if (!rules.length || rules.some((s) => s.oneSupervisorOnly === null)) out.push(`You already chose ${names} at this university. Whether you may contact a second professor is not verified, so check the rules first.`);
    else out.push(`You already chose ${names} at this university. Colleagues often compare messages, so make this one specific.`);
  }
  const week = Object.values(outreach).filter((o) => o.emailedOn && now.getTime() - Date.parse(o.emailedOn) < 7 * DAY && Date.parse(o.emailedOn) <= now.getTime()).length;
  if (week >= 5) out.push(`You marked ${week} emails as sent in the last 7 days. Mass emails are easy to spot and rarely get replies. Write fewer, more specific ones.`);
  if (kind === "first-contact" && contacted(prof.id)) out.push("You already emailed this professor. Use the follow-up template instead.");
  return out;
}
