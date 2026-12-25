import "server-only";
import { db } from "./db";
import { isStale } from "./deadline";
import type { Professor, Scholarship } from "./types";

export async function getScholarships(): Promise<Scholarship[]> {
  const rows = await db().scholarship.findMany({
    include: { history: { orderBy: { id: "desc" } }, admitted: true, source: true }, orderBy: [{ isDemo: "asc" }, { name: "asc" }],
  });
  return rows.map((r) => {
    const s = {
      ...r,
      history: r.history.map(({ at, kind, summary }) => ({ at, kind, summary })),
      admitted: r.admitted.map((a) => ({ isDemo: a.isDemo, degree: a.degree, cgpaRange: a.cgpaRange, englishScore: a.englishScore, publications: a.publications, outcome: a.outcome, year: a.year, sourceUrl: a.sourceUrl })),
      source: r.source && { lastCheckedAt: r.source.lastCheckedAt, lastResult: r.source.lastResult, lastError: r.source.lastError, diffSummary: r.source.diffSummary, readings: r.source.readings ?? [] },
    } as unknown as Scholarship;
    if (s.verification === "verified" && isStale(s.lastVerified, new Date())) s.verification = "stale";
    return s;
  });
}
export async function getScholarship(id: string) {
  return (await getScholarships()).find((s) => s.id === id) ?? null;
}
export async function getProfessors(): Promise<Professor[]> {
  return (await db().professor.findMany({ orderBy: { name: "asc" } })) as unknown as Professor[];
}
