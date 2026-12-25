import { relation, tagLabel, DOMAINS } from "./domains";
import type { Profile } from "./profile";
import type { Paper, Professor } from "./types";

export type Strictness = "exact" | "adjacent" | "all";
const STOP = new Set("low high large small cost fast deep one two three the and for with from into over under using based via new are can how what when does not its their our out learning methods approach analysis study model models data system systems towards toward between beyond without through than that this field fields other".split(" "));
export const keywords = (text: string) => [...new Set(text.toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => (w.length > 2 || w === "ai") && !/^\d+$/.test(w) && !STOP.has(w)))];
const stem = (w: string) => w.replace(/(ations?|ings?|ers?|ed|es|s)$/, "");

/** Words that describe the person's interests, taken only from their profile. */
export function interestWords(p: Profile): string[] {
  const subs = DOMAINS.flatMap((d) => d.subs).filter((s) => p.subfields.includes(s.id)).map((s) => s.label);
  return keywords([...subs, ...p.skills, ...p.projects.map((x) => `${x.title} ${x.description}`), ...p.publications.map((x) => x.title)].join(" "));
}
export function paperTopics(p: Profile, paper: Paper): string[] {
  const mine = new Set(interestWords(p).map(stem));
  return keywords(paper.title).filter((w) => stem(w).length > 2 && mine.has(stem(w)));
}
export const publishedRecently = (prof: Professor, now: Date) => prof.papers.some((x) => x.year >= now.getUTCFullYear() - 1);

export interface ProfessorMatch { score: number; reasons: { points: number; max: number; text: string }[]; relation: ReturnType<typeof relation>; bestPaper: Paper | null }
export function matchProfessor(p: Profile, prof: Professor, now: Date): ProfessorMatch {
  const rel = relation(p.domain, p.subfields, prof.tags);
  const shared = prof.tags.filter((t) => p.subfields.includes(t));
  const tagPoints = shared.length ? Math.min(60, 40 + (shared.length - 1) * 10) : rel === "domain" ? 25 : rel === "adjacent" ? 10 : 0;
  const reasons: ProfessorMatch["reasons"] = [{ points: tagPoints, max: 60, text: shared.length ? `Shared topics: ${shared.map(tagLabel).join(", ")}` : rel === "domain" ? "Same domain, different sub-field" : rel === "adjacent" ? "Works in a related field" : "No shared topics" }];
  const ranked = prof.papers.map((paper) => ({ paper, topics: paperTopics(p, paper) })).sort((a, b) => b.topics.length - a.topics.length || b.paper.year - a.paper.year);
  const best = ranked[0];
  reasons.push({ points: best ? Math.min(25, best.topics.length * 13) : 0, max: 25, text: !best ? "No papers on record" : best.topics.length ? `Recent paper on your topics (${best.topics.join(", ")}): “${best.paper.title}”` : "No recent paper title mentions your topics" });
  const recent = publishedRecently(prof, now);
  reasons.push({ points: recent ? 15 : 0, max: 15, text: recent ? "Published in the last two years" : "No paper from the last two years on record" });
  return { score: reasons.reduce((a, r) => a + r.points, 0), reasons, relation: rel, bestPaper: best?.paper ?? null };
}
export const passesStrictness = (m: ProfessorMatch, s: Strictness) => s === "all" || m.relation === "exact" || (s === "adjacent" && m.relation !== "none");
