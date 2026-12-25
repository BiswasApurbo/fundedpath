import { tagLabel } from "./domains";
import { flagClaims, wordCount } from "./mail";
import { matchProfessor } from "./professor-match";
import type { Profile } from "./profile";
import type { Professor, Scholarship } from "./types";

export const SECTIONS = [
  { key: "hook", label: "Opening", share: 0.12 },
  { key: "background", label: "Background", share: 0.22 },
  { key: "research", label: "Research and projects", share: 0.28 },
  { key: "why", label: "Why this programme", share: 0.23 },
  { key: "future", label: "Future plan", share: 0.15 },
] as const;
export type SectionKey = (typeof SECTIONS)[number]["key"];

/** A word target stated in the programme's own document list, or null. */
export function wordTarget(s: Scholarship | null): { words: number; kind: "about" | "at least" | "at most"; text: string } | null {
  for (const text of s?.documents ?? []) {
    if (!/statement|motivation|essay|letter|proposal|plan/i.test(text) || /recommend|reference/i.test(text)) continue;
    const m = /(about|around|max(?:imum)?|up to|at most|at least|min(?:imum)?)?\.?\s*(\d[\d,]*)\s*(\+)?\s*words/i.exec(text);
    if (m) return { words: Number(m[2].replace(/,/g, "")), kind: m[3] || /at least|min/i.test(m[1] ?? "") ? "at least" : /max|up to|at most/i.test(m[1] ?? "") ? "at most" : "about", text };
  }
  return null;
}

export interface OutlineSection { key: SectionKey; label: string; words: number | null; questions: string[]; facts: string[] }
const line = (...x: (string | false | null | undefined)[]) => x.filter(Boolean).join(". ").replace(/\.\./g, ".");
/** Questions to answer and facts to use. Facts are copied from the profile and the record; no prose is written for the user. */
export function outline(p: Profile, s: Scholarship | null, profs: Professor[], target: number | null, now: Date): OutlineSection[] {
  const people = s ? profs.filter((x) => x.university === s.university).map((x) => ({ x, m: matchProfessor(p, x, now) })).filter(({ m }) => m.relation !== "none").sort((a, b) => b.m.score - a.m.score).slice(0, 3) : [];
  const facts: Record<SectionKey, string[]> = {
    hook: [p.summary, p.domain && `Field: ${[tagLabel(p.domain), ...p.subfields.map(tagLabel)].join(", ")}`].filter(Boolean) as string[],
    background: [
      ...p.education.filter((e) => e.degree).map((e) => line(`${e.degree}${e.institution ? `, ${e.institution}` : ""}`, e.detail)),
      ...p.experience.filter((e) => e.title).map((e) => line(`${e.title}${e.organisation ? `, ${e.organisation}` : ""}`, e.summary)),
      ...(p.skills.length ? [`Skills: ${p.skills.join(", ")}`] : [])],
    research: [
      ...p.projects.filter((x) => x.title).map((x) => line(x.title, x.description, x.result && `Result: ${x.result}`)),
      ...p.publications.filter((x) => x.title).map((x) => `Publication: “${x.title}”${x.venue ? `, ${x.venue}` : ""}${x.year ? `, ${x.year}` : ""}`)],
    why: s ? [`${s.programme}${s.university ? `, ${s.university}` : ""}, ${s.country}`, !s.domainTags.includes("all") && `Fields: ${s.domainTags.map(tagLabel).join(", ")}`,
      s.studyMode && `Study type: ${{ thesis: "thesis-based", coursework: "coursework", either: "thesis or coursework" }[s.studyMode]}`, s.backgroundNote,
      ...people.map(({ x, m }) => `${x.name}, ${x.department}${m.bestPaper ? `. Recent paper: “${m.bestPaper.title}”` : ""}`)].filter(Boolean) as string[] : [],
    future: [],
  };
  const best = p.projects.find((x) => /\d/.test(x.result)) ?? p.projects[0];
  const questions: Record<SectionKey, string[]> = {
    hook: ["Which real problem or moment made you choose this field?", "What exactly do you want to study, in one sentence?"],
    background: ["Which courses or duties prepared you for this degree?", p.experience.length ? `What did you learn as ${p.experience[0].title || "an employee"} that you could not learn in class?` : "Which skill did you teach yourself, and how did you use it?"],
    research: best?.title ? [`In “${best.title}”, what was the problem, what did you do yourself, and what changed?`, best.result ? "How did you measure that result, and what would you improve?" : "What result can you prove? Leave out numbers you cannot show.", "What question did this work leave open?"] : ["Which project shows how you work? Add it to your profile first.", "What did you do yourself, and what was the result?"],
    why: [s ? `What does ${s.name.replace(/^\[Demo\]\s*/, "")} offer that your other options do not?` : "What does this programme offer that others do not?", people.length ? "Whose work fits yours, and which paper did you read?" : "Which course, lab or person there fits your plan? Name it after reading the official page.", s?.id.startsWith("commonwealth") ? "Which development theme does your plan serve?" : "Which part of your background makes you ready for it?"],
    future: ["What will you do in the first two years after graduating?", "Who benefits from it, and how?", ...(s && /commonwealth|si-global|daad|vliruos|csc|mext/.test(s.id) ? ["How will you use it in your home country?"] : [])],
  };
  return SECTIONS.map(({ key, label, share }) => ({ key, label, words: target ? Math.round((target * share) / 5) * 5 : null, questions: questions[key], facts: facts[key] }));
}

const WORN = [/since (?:my )?childhood/i, /ever since i was/i, /\bpassionate about\b/i, /from a young age/i, /dream(?:ed|t)? of/i, /world[- ]class/i, /prestigious/i, /in today's (?:fast|modern|world)/i];
export interface StatementCheck { words: number; notes: { level: "fix" | "consider"; text: string }[] }
export function checkStatement(text: Partial<Record<string, string>>, p: Profile, s: Scholarship | null, profs: Professor[], target: number | null, kind: "about" | "at least" | "at most" = "about"): StatementCheck {
  const full = joinSections(text), words = wordCount(full), notes: StatementCheck["notes"] = [];
  if (!words) return { words, notes };
  const empty = SECTIONS.filter((x) => !text[x.key]?.trim());
  if (empty.length) notes.push({ level: "consider", text: `Still empty: ${empty.map((x) => x.label.toLowerCase()).join(", ")}.` });
  if (target) {
    if (words > target * (kind === "about" ? 1.1 : 1) && kind !== "at least") notes.push({ level: "fix", text: `${words - target} words over the ${target} word target.` });
    else if (words < target * (kind === "at least" ? 1 : 0.85) && kind !== "at most" && !empty.length) notes.push({ level: kind === "at least" ? "fix" : "consider", text: `${target - words} words under the ${target} word target.` });
  }
  if (s && text.why?.trim()) {
    const names = [s.university, s.name, ...profs.filter((x) => x.university === s.university).map((x) => x.name.split(" ").at(-1))].filter(Boolean) as string[];
    const key = names.flatMap((n) => n.replace(/\[Demo\]/, "").split(/[^\p{L}]+/u)).filter((w) => w.length > 3 && !/^(university|universities|institute|institutions|science|technology|scholarship|fellowship|master|programme|program|higher|education|host|with|rule|from|friendly|global|professionals)$/i.test(w));
    if (!key.some((w) => text.why!.toLowerCase().includes(w.toLowerCase()))) notes.push({ level: "fix", text: "“Why this programme” names nothing about this programme. A reader will notice that it could be sent anywhere." });
  }
  const other = WORN.map((r) => r.exec(full)?.[0]).filter(Boolean);
  if (other.length) notes.push({ level: "consider", text: `Common phrases that readers skip: ${other.map((x) => `“${x}”`).join(", ")}. Replace them with something only you could write.` });
  const context = { scholarship: s, professor: null };
  const known = JSON.stringify(profs.filter((x) => x.university === s?.university)).toLowerCase();
  for (const f of flagClaims(full, p, context)) {
    const items = f.why.replace(/^Not in your profile: /, "").split(", ").filter((w) => { const bare = w.replace(/[“”]/g, "").toLowerCase(); return !(known.includes(bare)); });
    if (items.length) notes.push({ level: "consider", text: `Check that you can prove this: “${f.sentence}” Not in your profile: ${items.join(", ")}.` });
  }
  return { words, notes };
}
export const joinSections = (t: Partial<Record<string, string>>) => SECTIONS.map((x) => t[x.key]?.trim()).filter(Boolean).join("\n\n");
