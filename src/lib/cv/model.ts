import { domainOf, tagLabel } from "../domains";
import type { Profile } from "../profile";
import { keywords } from "../professor-match";
import type { Scholarship } from "../types";

export type Template = "ats" | "academic" | "europass";
export const TEMPLATES: Record<Template, { label: string; note: string; maxPages: number }> = {
  ats: { label: "ATS, one page", note: "Single column and standard headings", maxPages: 1 },
  academic: { label: "Academic, two pages", note: "Publications come first", maxPages: 2 },
  europass: { label: "Europass style", note: "Labelled sections, including language bands", maxPages: 2 },
};
export interface CvItem { title?: string; right?: string; sub?: string; text?: string }
export interface CvSection { heading: string; items: CvItem[] }
export interface CvDoc { name: string; contact: string; sections: CvSection[] }

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const month = (s: string) => { const m = /^(\d{4})-(\d{2})/.exec(s); return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : s; };
const range = (a: string, b: string) => (a || b ? `${month(a) || "Start not given"} – ${b ? month(b) : "Present"}` : "");
const join = (parts: (string | false | null | undefined)[], sep = ", ") => parts.filter(Boolean).join(sep);
const sentence = (s: string) => (s && !/[.!?]$/.test(s.trim()) ? `${s.trim()}.` : s.trim());

const text = {
  project: (x: Profile["projects"][number]) => `${x.title} ${x.description} ${x.result} ${x.tech}`,
  publication: (x: Profile["publications"][number]) => `${x.title} ${x.venue}`,
  experience: (x: Profile["experience"][number]) => `${x.title} ${x.organisation} ${x.summary}`,
};
const GENERIC = new Set("master masters science programme programmes program university universities scholarship fellowship study degree subjects institution technology any eligible english taught hungarian chinese french swedish doctoral doctorate phd msc joint year one full time courses course postgraduate selected related interdisciplinary".split(" "));
/** Topic words describing the scholarship. Used to reorder real content, never to add any. */
export function scholarshipKeywords(s: Scholarship, domain = "", subfields: string[] = []): string[] {
  const fields = s.domainTags.filter((t) => t !== "all");
  // A record can span many fields; only the applicant's own field is relevant when it is one of them.
  const own = fields.filter((t) => domainOf(t)?.id === domain);
  const tags = [...new Set(own.length ? [...own.flatMap((t) => (t === domain && subfields.length ? subfields : [t]))] : fields)].map(tagLabel);
  return keywords([...tags, s.programme].join(" ")).filter((w) => !GENERIC.has(w));
}
const hits = (t: string, words: string[]) => { const have = new Set(keywords(t)); return words.filter((w) => have.has(w)).length; };
const rank = <T,>(items: T[], f: (x: T) => string, words: string[]) => items.map((x, i) => ({ x, i, n: hits(f(x), words) })).sort((a, b) => b.n - a.n || a.i - b.i).map((r) => r.x);

/** Same content, most relevant first. */
export function tailor(p: Profile, words: string[]): Profile {
  if (!words.length) return p;
  return { ...p, skills: rank(p.skills, (x) => x, words), projects: rank(p.projects, text.project, words), publications: rank(p.publications, text.publication, words) };
}

export function buildCv(p: Profile, template: Template): CvDoc {
  const i = p.ielts;
  const bands = [i.listening, i.reading, i.writing, i.speaking].every((v) => v !== null)
    ? `IELTS: Listening ${i.listening!.toFixed(1)}, Reading ${i.reading!.toFixed(1)}, Writing ${i.writing!.toFixed(1)}, Speaking ${i.speaking!.toFixed(1)}` : "";
  const S = {
    summary: { heading: "Summary", items: p.summary ? [{ text: p.summary }] : [] },
    education: { heading: "Education", items: p.education.map((e) => ({ title: e.degree, right: range(e.start, e.end), sub: e.institution, text: e.detail })) },
    experience: { heading: "Experience", items: p.experience.map((e) => ({ title: e.title, right: range(e.start, e.end), sub: e.organisation, text: e.summary })) },
    projects: { heading: "Projects", items: p.projects.map((x) => ({ title: x.title, text: join([sentence(x.description), x.result && sentence(`Result: ${x.result}`), x.tech && `Tools: ${x.tech}.`], " ") })) },
    publications: { heading: "Publications", items: p.publications.map((x) => ({ text: join([x.authors, x.title && `“${x.title}”`, x.venue, x.year, x.url]) + "." })) },
    skills: { heading: "Skills", items: p.skills.length ? [{ text: p.skills.join(", ") }] : [] },
    languages: { heading: "Languages", items: [bands && { text: bands }, p.moiAvailable && { text: "English: Medium of Instruction certificate available" }].filter(Boolean) as CvItem[] },
    referees: { heading: "Referees", items: p.referees.map((r) => ({ title: r.name, sub: join([r.position, r.institution]), text: join([r.relation, r.email]) })) },
    personal: { heading: "Personal information", items: p.citizenship ? [{ text: `Nationality: ${p.citizenship}` }] : [] },
  } satisfies Record<string, CvSection>;
  const order = {
    ats: [S.summary, S.education, S.experience, S.projects, S.publications, S.skills, S.languages],
    academic: [S.summary, S.education, S.publications, { ...S.projects, heading: "Research projects" }, S.experience, S.skills, S.languages, S.referees],
    europass: [S.personal, { ...S.summary, heading: "About me" }, { ...S.experience, heading: "Work experience" }, { ...S.education, heading: "Education and training" }, { ...S.languages, heading: "Language skills" }, { ...S.skills, heading: "Digital and technical skills" }, S.projects, S.publications],
  }[template];
  return { name: p.name || "Your name", contact: join([p.email, p.phone, p.location, p.website], " | "), sections: order.filter((s) => s.items.length > 0) };
}
export const cvText = (d: CvDoc) => [d.name, d.contact, ...d.sections.flatMap((s) => [s.heading, ...s.items.map((i) => join([i.title, i.sub, i.right, i.text], " "))])].join("\n");

export function coverage(d: CvDoc, words: string[]): { found: string[]; absent: string[]; percent: number | null } {
  const have = new Set(keywords(cvText(d)));
  const found = words.filter((w) => have.has(w));
  return { found, absent: words.filter((w) => !have.has(w)), percent: words.length ? Math.round((found.length / words.length) * 100) : null };
}
