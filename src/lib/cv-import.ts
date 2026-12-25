import { COUNTRIES } from "./countries";
import type { Profile } from "./profile";

/** One thing found in the CV. Nothing is applied until the user ticks it. */
export interface Found { id: string; group: "About you" | "Academics" | "English" | "Work" | "Projects" | "Publications" | "Skills"; label: string; value: string; current: string | null; apply: (p: Profile) => Profile }
export interface CvReading { found: Found[]; notes: string[] }

type Key = "summary" | "education" | "experience" | "projects" | "publications" | "skills" | "languages" | "referees" | "other";
const HEADINGS: [Key, RegExp][] = [
  ["summary", /^(professional |career |personal )?(summary|profile|objective|statement)$|^about( me)?$/], ["education", /^education( and training| background)?$|^academic (background|qualifications?|records?)$/],
  ["experience", /^(work|professional|employment|job|industry|teaching|research)? ?(experience|history)s?$|^employment$/], ["projects", /^(research |personal |academic |selected |key |notable )?projects?$/],
  ["publications", /^(selected |research )?publications?$|^papers$/], ["skills", /^(technical |digital and technical |key |core |computer )?(skills|competenc(?:y|ies))( and tools)?$|^technologies$/],
  ["languages", /^languages?( skills| proficiency)?$|^english( proficiency| language)?$|^test scores$|^ielts$/], ["referees", /^(academic )?(referees?|references?)$/],
  ["other", /^(honou?rs|awards|achievements|certifications?|certificates|training|courses|activities|extracurricular|interests|hobbies|volunteer|leadership|personal (information|details)|declaration|scholarships?)( .{0,30})?$/],
];
const BULLET = /^\s*(?:[•●▪◦‣∙·*]|[-–—](?=\s))\s*/;
const heading = (line: string): Key | null => { const t = line.replace(BULLET, "").replace(/[:\s]+$/, "").replace(/&/g, "and").trim().toLowerCase(); return t.length < 45 ? HEADINGS.find(([, re]) => re.test(t))?.[0] ?? null : null; };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const M = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
const POINT = `(?:${M}\\s*,?\\s*(?:19|20)\\d\\d|(?:0?[1-9]|1[0-2])[/.](?:19|20)\\d\\d|(?:19|20)\\d\\d-(?:0[1-9]|1[0-2])|(?:19|20)\\d\\d)`;
const RANGE = new RegExp(`\\(?(${POINT})\\s*(?:–|—|-|to|until)\\s*(${POINT}|present|current|now|ongoing|today)\\)?`, "i");
/** YYYY-MM, or empty when the CV gives no month. A month is never guessed. */
export function toMonth(s: string): string {
  const t = s.trim().toLowerCase(), y = /(19|20)\d\d/.exec(t)?.[0];
  if (!y) return "";
  const word = MONTHS.findIndex((m) => t.startsWith(m));
  const n = word >= 0 ? word + 1 : Number(/^(\d{1,2})[/.]/.exec(t)?.[1] ?? /-(\d\d)$/.exec(t)?.[1] ?? 0);
  return n ? `${y}-${String(n).padStart(2, "0")}` : "";
}
export function toDate(s: string): string {
  const iso = /\b((?:19|20)\d\d)-(\d\d)-(\d\d)\b/.exec(s); if (iso) return iso[0];
  const w = new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+(${M})\\s*,?\\s*((?:19|20)\\d\\d)`, "i").exec(s) ?? null;
  const us = w ? null : new RegExp(`(${M})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+((?:19|20)\\d\\d)`, "i").exec(s);
  const [day, mon, year] = w ? [w[1], w[2], w[3]] : us ? [us[2], us[1], us[3]] : ["", "", ""];
  if (day) return `${year}-${String(MONTHS.indexOf(mon.slice(0, 3).toLowerCase()) + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
  // 05/06/2002 has two readings, so only an unambiguous day is accepted.
  const n = /\b(\d{1,2})[/.-](\d{1,2})[/.-]((?:19|20)\d\d)\b/.exec(s);
  return n && Number(n[1]) > 12 && Number(n[1]) <= 31 && Number(n[2]) <= 12 ? `${n[3]}-${n[2].padStart(2, "0")}-${n[1]}` : "";
}

interface Entry { title: string; rest: string[]; start: string; end: string; years: string }
/** Splits a section into entries: after a gap, after a bullet list, or at a second date. */
function entries(lines: string[], starts?: RegExp): Entry[] {
  const groups: string[][] = [];
  let open: string[] | null = null, gap = false;
  lines.forEach((raw, i) => {
    if (!raw.trim()) { gap = true; return; }
    const bullet = BULLET.test(raw), text = raw.replace(BULLET, "").trim(), prev = open?.at(-1) ?? "";
    const dated = RANGE.test(raw), had = open?.some((x) => RANGE.test(x)) ?? false, next = lines[i + 1]?.trim() ?? "";
    const titleLike = !bullet && text.length < 90 && /^[\p{Lu}\d“"]/u.test(text) && !/[.;,]$/.test(text);
    const fresh = !open || (!bullet && titleLike && ((starts?.test(text) && open.some((x) => starts.test(x))) || (gap && (open.length > 1 || dated)) || (dated && had) || (BULLET.test(prev)) || (/[.!?]$/.test(prev) && next !== "" && !dated && open.length > 1)));
    if (fresh) groups.push(open = [raw]); else open!.push(raw);
    gap = false;
  });
  return groups.map((g) => {
    const all = g.join("\n"), r = RANGE.exec(all);
    const clean = g.map((l, i) => l.replace(RANGE, "").replace(BULLET, "").replace(/\t/g, " ").replace(/\s{2,}/g, " ").replace(/^[\s|,()–-]+/, "").replace(i === 0 || RANGE.test(l) ? /[\s|,(–-]+$/ : /\s+$/, "").trim()).filter(Boolean);
    const end = r ? (/present|current|now|ongoing|today/i.test(r[2]) ? "" : toMonth(r[2])) : "";
    return { title: clean[0] ?? "", rest: clean.slice(1), start: r ? toMonth(r[1]) : "", end, years: r ? r[0].replace(/[()]/g, "") : "" };
  }).filter((e) => e.title);
}
const SPLIT = /\s+(?:at|@)\s+|\s*[|]\s*|\s+[–—-]\s+/;
const DEGREE = /\b(b\.?\s?sc|bachelor|b\.?\s?a\b|b\.?\s?eng|b\.?\s?tech|bba|mbbs|llb|m\.?\s?sc|master|m\.?\s?a\b|m\.?\s?eng|mba|m\.?\s?phil|ph\.?\s?d|doctor|diploma|hsc|ssc|higher secondary|secondary school|a[- ]levels?|o[- ]levels?)/i;
const ORG = /universit|institut|college|school|academy|polytechnic|\bltd\b|limited|\binc\b|company|corporation|laborator|\blab\b|bank|\bbuet\b|foundation/i;
const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") === b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const cut = (s: string, n = 4000) => s.slice(0, n);

export function readCv(text: string, p: Profile, now: Date): CvReading {
  const lines = text.replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n");
  const head: string[] = [], parts: Partial<Record<Key, string[]>> = {}, skipped: string[] = [];
  let at: Key | null = null;
  for (const l of lines) { const h = heading(l); if (h) { at = h; parts[h] ??= []; if (h === "other") skipped.push(l.replace(/[:\s]+$/, "").trim()); } else if (at) parts[at]!.push(l); else head.push(l); }
  const found: Found[] = [], notes: string[] = [];
  const single = (key: "name" | "email" | "phone" | "website" | "location" | "citizenship" | "dateOfBirth" | "summary", label: string, value: string) => { const v = cut(value.trim()); if (v && v !== p[key]) found.push({ id: key, group: "About you", label, value: v, current: p[key] || null, apply: (x) => ({ ...x, [key]: v }) }); };

  const top = head.flatMap((l) => l.split(/\s*[|•·\t]\s*/)).map((x) => x.trim()).filter(Boolean);
  single("name", "Full name", top.find((l, i) => /^[\p{L}][\p{L}.'’-]*(\s+[\p{L}][\p{L}.'’-]*){1,4}$/u.test(l) && l.length < 60 && !/curriculum|vitae|résumé|resume|\bcv\b/i.test(l) && (i === 0 || !/engineer|student|developer|graduate|researcher/i.test(l))) ?? "");
  // Contact details come from the top of the page, so a referee's address is never taken for the user's.
  const contact = [...head, ...(parts.other ?? [])].join("\n"), full = lines.join("\n");
  single("email", "Email", /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(contact)?.[0] ?? "");
  const phone = /(?:\+|\b)\d[\d\s().-]{8,18}\d\b/.exec(contact.replace(/\b(?:19|20)\d\d\s*[-–]\s*(?:19|20)\d\d\b/g, ""))?.[0] ?? "", digits = phone.replace(/\D/g, "").length;
  if (digits >= 10 && digits <= 15) single("phone", "Phone", phone);
  single("website", "Website", /(?:https?:\/\/|www\.)[^\s|,]+|(?:github\.com|linkedin\.com\/in)\/[^\s|,]+/i.exec(contact.replace(/[\w.+-]+@\S+/g, ""))?.[0].replace(/^(?!https?:)/i, "https://") ?? "");
  single("location", "City and country", top.map((l) => l.replace(/^(address|location)\s*:\s*/i, "")).find((l) => l.length < 80 && !l.includes("@") && COUNTRIES.some((c) => new RegExp(`(^|,\\s*)${c}\\.?$`, "i").test(l))) ?? "");
  const nation = /(?:nationality|citizenship|citizen of)\s*[:-]?\s*(?:by birth\s*)?([A-Za-z ]{3,30})/i.exec(full)?.[1].trim() ?? "";
  single("citizenship", "Citizenship", COUNTRIES.find((c) => nation.toLowerCase().startsWith(c.toLowerCase())) ?? (/^bangladeshi/i.test(nation) ? "Bangladesh" : ""));
  const born = /(?:date of birth|d\.?o\.?b\.?|born)\s*(?:on)?\s*[:-]?\s*([^\n|]{6,30})/i.exec(full)?.[1] ?? "";
  if (born && toDate(born)) single("dateOfBirth", "Date of birth", toDate(born)); else if (born) notes.push(`The date of birth “${born.trim()}” can be read in two ways. Enter it yourself.`);
  single("summary", "Summary", (parts.summary ?? []).map((l) => l.replace(BULLET, "").trim()).filter(Boolean).join(" "));

  const listed = <K extends "education" | "experience" | "projects" | "publications">(key: K, group: Found["group"], label: string, item: Profile[K][number], title: string, shown: string) => {
    if ((p[key] as { title?: string; degree?: string }[]).some((x) => same(x.title ?? x.degree ?? "", title))) return;
    found.push({ id: `${key}-${found.length}`, group, label, value: shown, current: null, apply: (x) => ({ ...x, [key]: [...x[key], item] }) });
  };
  const join = (x: (string | false)[], sep = ", ") => x.filter(Boolean).join(sep);
  const when = (e: Entry) => (e.start ? `${e.start} to ${e.end || (/present|current|now|ongoing|today/i.test(e.years) ? "now" : "no month given")}` : e.years);

  const edu = entries(parts.education ?? [], DEGREE).map((e) => {
    // Some CVs print the school first and the degree below it.
    const all = [e.title, ...e.rest], i = all.findIndex((l) => DEGREE.test(l)), first = i < 0 ? e.title : all[i];
    const [a, ...b] = first.split(SPLIT), others = all.filter((l) => l !== first);
    const org = b.find((x) => ORG.test(x)) ?? others.find((l) => ORG.test(l) && l.length < 100) ?? "", degree = i < 0 ? first : join([a, ...b.filter((x) => x !== org)], " – ");
    return { ...e, degree, institution: org, detail: join([!e.start && e.years, ...others.filter((l) => l !== org)], ". ").replace(/\.\. /g, ". ") };
  });
  for (const e of edu) listed("education", "Academics", "Education", { degree: cut(e.degree), institution: cut(e.institution), start: e.start, end: e.end, detail: cut(e.detail) }, e.degree, join([e.degree, e.institution, when(e)]));
  const level = (s: string) => (/\b(ph\.?\s?d|doctor)/i.test(s) ? 3 : /\b(m\.?\s?sc|master|m\.?\s?a\b|m\.?\s?eng|mba|m\.?\s?phil)/i.test(s) ? 2 : /\b(b\.?\s?sc|bachelor|b\.?\s?a\b|b\.?\s?eng|b\.?\s?tech|bba|mbbs|llb)/i.test(s) ? 1 : 0);
  // School results are often 5.00 out of 5.00, so only a university entry counts as CGPA.
  const uni = edu.filter((e) => level(e.degree) > 0).sort((a, b) => level(b.degree) - level(a.degree));
  const GPA = /\bC?GPA\b[^\d\n]{0,14}(\d{1,3}(?:\.\d{1,2})?)(?:\s*(?:\/|out of|on a scale of)\s*(\d{1,3}(?:\.\d{1,2})?))?/i;
  const g = uni.map((e) => GPA.exec(`${e.title} ${e.detail} ${e.rest.join(" ")}`)).find(Boolean);
  if (g) {
    const v = Number(g[1]), scale = Number(g[2] ?? 0);
    if (![4, 5, 10, 100].includes(scale)) notes.push(`CGPA ${g[1]} was found${scale ? ` with scale ${g[2]}` : " without its scale"}. Enter it yourself.`);
    else if (v <= scale && (v !== p.cgpa || scale !== p.cgpaScale)) found.push({ id: "cgpa", group: "Academics", label: "CGPA", value: `${v} out of ${scale}`, current: p.cgpa === null ? null : `${p.cgpa} out of ${p.cgpaScale}`, apply: (x) => ({ ...x, cgpa: v, cgpaScale: scale }) });
  }
  const finished = uni.filter((e) => e.end && e.end <= now.toISOString().slice(0, 7))[0], done = finished ? (level(finished.degree) >= 2 ? "master" : "bachelor") : "";
  if (done && done !== p.highestDegree) found.push({ id: "highestDegree", group: "Academics", label: "Highest completed degree", value: done === "master" ? "Master's" : "Bachelor's", current: p.highestDegree || null, apply: (x) => ({ ...x, highestDegree: done }) });

  if (/ielts/i.test(full)) {
    const zone = full.slice(Math.max(0, full.search(/ielts/i) - 40), full.search(/ielts/i) + 320);
    const band = (m: string) => { const x = new RegExp(`${m}\\s*(?:[:=(–-]|band)?\\s*(\\d(?:\\.[05])?)(?![\\d.])`, "i").exec(zone); return x && Number(x[1]) <= 9 ? Number(x[1]) : null; };
    const b = { listening: band("listening"), reading: band("reading"), writing: band("writing"), speaking: band("speaking") }, v = Object.values(b);
    const text = (i: Profile["ielts"]) => `Listening ${i.listening}, Reading ${i.reading}, Writing ${i.writing}, Speaking ${i.speaking}`;
    if (v.some((x) => x === null)) notes.push("IELTS is mentioned without all four module scores. Enter them yourself.");
    else if (text(b) !== text(p.ielts)) found.push({ id: "ielts", group: "English", label: "IELTS", value: text(b), current: Object.values(p.ielts).some((x) => x !== null) ? text(p.ielts).replace(/null/g, "–") : null, apply: (x) => ({ ...x, ielts: b }) });
  }
  if (!p.moiAvailable && /(?:medium of instruction|\bmoi\b)\s*(?:\(moi\)\s*)?(?:certificate|letter)/i.test(full)) found.push({ id: "moi", group: "English", label: "MOI certificate", value: "Available", current: null, apply: (x) => ({ ...x, moiAvailable: true }) });

  for (const e of entries(parts.experience ?? [])) {
    const [a, b] = e.title.split(SPLIT), sub = !b && e.rest[0] && e.rest[0].length < 80 && !/[.!?]$/.test(e.rest[0]) ? e.rest[0] : "";
    const flip = Boolean(sub) && ORG.test(e.title) && !ORG.test(sub), title = flip ? sub : a, organisation = flip ? e.title : (b ?? sub);
    const summary = e.rest.filter((l) => l !== sub).join(" "), hours = /(\d{1,2})\s*(?:hours|hrs?)\s*(?:\/|per|a)\s*week/i.exec([e.title, ...e.rest].join(" "));
    listed("experience", "Work", "Job", { title: cut(title), organisation: cut(organisation), start: e.start, end: e.end, hoursPerWeek: hours ? Number(hours[1]) : null, summary: cut(summary) }, title, join([title, organisation, when(e) || "no dates found"]));
  }
  for (const e of entries(parts.projects ?? [])) {
    const body = e.rest.join(" "), tech = /(?:tools|tech(?:nologies| stack)?|built with|stack)\s*(?:used)?\s*:\s*([^\n]+?)\.?$/i.exec(body), result = /\bresults?\s*:\s*(.+?)(?:\.\s|\.?$)/i.exec(tech ? body.slice(0, tech.index).trim() : body);
    let description = tech ? body.slice(0, tech.index) : body;
    if (result) description = description.replace(result[0], " ");
    listed("projects", "Projects", "Project", { title: cut(e.title), description: cut(description.replace(/\s+/g, " ").trim()), result: cut(result?.[1].trim() ?? ""), tech: cut(tech?.[1].trim() ?? "") }, e.title, join([e.title, result?.[1] ?? "", tech?.[1] ?? ""], ". "));
  }
  const pubs: string[] = []; let ended = true;
  for (const raw of parts.publications ?? []) { const l = raw.trim(); if (!l) { ended = true; continue; } const mark = /^(?:\[\d+\]|\d+[.)])\s+/.test(l) || BULLET.test(raw), t = l.replace(/^(?:\[\d+\]|\d+[.)])\s+/, "").replace(BULLET, ""); if (mark || ended || !pubs.length) pubs.push(t); else pubs[pubs.length - 1] += ` ${t}`; ended = /\.$/.test(l) && /(19|20)\d\d|https?:/.test(l); }
  for (const t of pubs) {
    const q = /[“"]([^”"]{8,})[”"]/.exec(t), year = [...t.matchAll(/\b(?:19|20)\d\d\b/g)].at(-1)?.[0] ?? "", url = /https?:\/\/[^\s,]+?(?=[.,]?(?:\s|$))/.exec(t)?.[0] ?? "";
    const title = (q ? q[1] : t).replace(/[,.]$/, ""), authors = q ? t.slice(0, q.index).replace(/[\s,.]+$/, "") : "";
    const venue = q ? t.slice(q.index + q[0].length).replace(url, "").replace(year, "").replace(/^[\s,.]+|[\s,.()]+$/g, "").replace(/^in\s+/i, "") : "";
    listed("publications", "Publications", "Publication", { title: cut(title), venue: cut(venue), year, authors: cut(authors), url }, title, join([title, venue, year]));
  }
  const skills = (parts.skills ?? []).join("\n").split("\n").flatMap((l) => l.replace(BULLET, "").replace(/^[^:,]{2,40}:\s*/, "").split(/[,;•|·\t]|\s\/\s/)).map((x) => x.trim().replace(/\.$/, "")).filter((x) => x && x.length <= 40 && x.split(/\s+/).length <= 5);
  const fresh = [...new Map(skills.map((x) => [x.toLowerCase(), x])).values()].filter((x) => !p.skills.some((y) => same(x, y)));
  if (fresh.length) found.push({ id: "skills", group: "Skills", label: fresh.length === 1 ? "1 skill" : `${fresh.length} skills`, value: fresh.join(", "), current: null, apply: (x) => ({ ...x, skills: [...x.skills, ...fresh.filter((n) => !x.skills.some((y) => same(n, y)))] }) });
  if (parts.referees?.some((l) => l.trim())) notes.push("Referees are not imported. Ask each person first, then add them yourself.");
  if (skipped.length) notes.push(`Not read: ${[...new Set(skipped)].join(", ")}.`);
  return { found, notes };
}
/** Applies only the ticked findings. The fictional demo profile is never mixed with real data. */
export const applyFound = (p: Profile, chosen: Found[], blank: Profile): Profile => chosen.reduce((x, f) => f.apply(x), p.isDemo ? blank : p);
