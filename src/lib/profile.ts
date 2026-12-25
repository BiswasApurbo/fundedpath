import { z } from "zod";

const text = z.string().max(4000).default("");
const num = z.number().finite().nullable().default(null);
const band = z.number().min(0).max(9).nullable().default(null);

export const profileSchema = z.object({
  isDemo: z.boolean().default(false),
  name: text, email: text, phone: text, location: text, website: text,
  citizenship: text, dateOfBirth: text,
  domain: text, subfields: z.array(z.string()).default([]),
  degreeTarget: z.enum(["MSc", "PhD", ""]).default(""),
  highestDegree: z.enum(["", "none", "bachelor", "master"]).default(""), finalYear: z.boolean().default(false),
  cgpa: num, cgpaScale: z.number().positive().default(4),
  ielts: z.object({ listening: band, reading: band, writing: band, speaking: band }).default({ listening: null, reading: null, writing: null, speaking: null }),
  moiAvailable: z.boolean().default(false),
  summary: text,
  education: z.array(z.object({ degree: text, institution: text, start: text, end: text, detail: text })).default([]),
  publications: z.array(z.object({ title: text, venue: text, year: text, authors: text, url: text })).default([]),
  projects: z.array(z.object({ title: text, description: text, result: text, tech: text })).default([]),
  skills: z.array(z.string().max(80)).default([]),
  experience: z.array(z.object({ title: text, organisation: text, start: text, end: text, hoursPerWeek: num, summary: text })).default([]),
  referees: z.array(z.object({ name: text, position: text, institution: text, email: text, relation: text })).default([]),
  needsSpouseSupport: z.boolean().default(false),
  budget: num, budgetCurrency: z.string().default("USD"),
  targetCountries: z.array(z.string()).default([]),
});
export type Profile = z.infer<typeof profileSchema>;
export const emptyProfile = (): Profile => profileSchema.parse({});

/** Fictional person. Loaded only when the user presses "Load demo profile". */
export const demoProfile = (): Profile => profileSchema.parse({
  isDemo: true, name: "Demo Student", email: "demo.student@example.com", location: "Dhaka, Bangladesh", citizenship: "Bangladesh", dateOfBirth: "2002-05-14",
  domain: "computing", subfields: ["computer-vision", "ai-ml"], degreeTarget: "MSc", highestDegree: "bachelor", cgpa: 3.52, cgpaScale: 4,
  ielts: { listening: 7, reading: 7, writing: 5.5, speaking: 6.5 }, moiAvailable: true,
  summary: "Computer science graduate interested in reliable computer vision for agriculture.",
  education: [{ degree: "BSc in Computer Science and Engineering", institution: "Example University", start: "2021-01", end: "2024-12", detail: "CGPA 3.52 / 4.00. Medium of instruction: English." }],
  publications: [{ title: "Lightweight Leaf Disease Classification on Low-Cost Phones", venue: "Example Student Conference", year: "2025", authors: "Demo Student, A. Example", url: "" }],
  projects: [
    { title: "Leaf disease classifier", description: "Trained a compact image classifier for rice leaf disease and ran it offline on Android.", result: "Reached 91% test accuracy with a 6 MB model", tech: "Python, PyTorch, OpenCV" },
    { title: "Bus arrival tracker", description: "Built a web app that shows live bus positions for one campus route.", result: "", tech: "TypeScript, React, PostgreSQL" }],
  skills: ["Python", "PyTorch", "OpenCV", "Machine learning", "Computer vision", "TypeScript", "SQL"],
  experience: [{ title: "Junior Software Engineer", organisation: "Example Software Ltd", start: "2025-02", end: "", hoursPerWeek: 40, summary: "Maintain image-processing services used by two internal teams." }],
  referees: [
    { name: "Dr. Example Advisor", position: "Associate Professor", institution: "Example University", email: "advisor@example.com", relation: "Thesis supervisor" },
    { name: "Dr. Example Lecturer", position: "Assistant Professor", institution: "Example University", email: "lecturer@example.com", relation: "Course teacher" }],
  budget: 5000, budgetCurrency: "USD", targetCountries: ["Saudi Arabia", "Hungary", "Sweden"],
});

/** IELTS overall band: the mean of four modules, rounded to the nearest half with .25 and .75 rounding up. */
export function ieltsOverall(i: Profile["ielts"]): number | null {
  const v = [i.listening, i.reading, i.writing, i.speaking];
  if (v.some((x) => x === null)) return null;
  return Math.floor(((v as number[]).reduce((a, b) => a + b, 0) / 4) * 2 + 0.5) / 2;
}

const monthIndex = (s: string) => { const m = /^(\d{4})-(\d{2})/.exec(s); return m ? Number(m[1]) * 12 + Number(m[2]) - 1 : null; };
/** Total hours and years from dated entries. Entries without a start date, or without weekly hours, are not counted as hours. */
export function workTotals(p: Pick<Profile, "experience">, now: Date): { hours: number; years: number; incomplete: number } {
  let hours = 0, incomplete = 0;
  const months = new Set<number>();
  const current = now.getUTCFullYear() * 12 + now.getUTCMonth();
  for (const e of p.experience) {
    const start = monthIndex(e.start), end = e.end ? monthIndex(e.end) : current;
    if (start === null || end === null || end < start) { incomplete++; continue; }
    const last = Math.min(end, current);
    if (last < start) continue;
    for (let m = start; m <= last; m++) months.add(m);
    if (e.hoursPerWeek === null) incomplete++;
    else hours += (last - start + 1) * (52 / 12) * e.hoursPerWeek;
  }
  return { hours: Math.round(hours), years: Math.round((months.size / 12) * 10) / 10, incomplete };
}

export function completeness(p: Profile): { percent: number; missing: { label: string; anchor: string }[] } {
  const checks: [string, string, boolean][] = [
    ["Name", "basics", !!p.name], ["Citizenship", "basics", !!p.citizenship], ["Date of birth", "basics", !!p.dateOfBirth],
    ["Domain", "field", !!p.domain], ["At least one sub-field", "field", p.subfields.length > 0],
    ["Degree target", "field", !!p.degreeTarget], ["Highest completed degree", "academics", !!p.highestDegree], ["CGPA", "academics", p.cgpa !== null],
    ["IELTS scores or MOI", "english", ieltsOverall(p.ielts) !== null || p.moiAvailable], ["Education", "academics", p.education.length > 0],
    ["A project or publication", "research", p.projects.length + p.publications.length > 0], ["Three or more skills", "research", p.skills.length >= 3],
    ["Two referees", "referees", p.referees.length >= 2], ["Yearly budget", "money", p.budget !== null],
  ];
  const missing = checks.filter((c) => !c[2]).map(([label, anchor]) => ({ label, anchor }));
  return { percent: Math.round(((checks.length - missing.length) / checks.length) * 100), missing };
}
