import { DAY } from "./deadline";
import type { Scholarship } from "./types";

type S = Omit<Scholarship, "history" | "admitted">;
/** The facts an applicant needs. A rule that the official list was read for and does not contain counts as known. */
const FACTS: [string, (s: S) => boolean][] = [
  ["Deadline", (s) => s.deadlineDate !== null], ["Citizenship rule", (s) => s.citizenships !== null], ["Previous degree", (s) => s.requiredDegree !== null],
  ["Subject background", (s) => s.requiredBackground !== null || s.noRequirement.includes("background")], ["Minimum CGPA", (s) => s.cgpaMin !== null || s.noRequirement.includes("cgpa")],
  ["Age limit", (s) => s.ageMax !== null || s.noRequirement.includes("age")], ["Work experience", (s) => s.workMinHours !== null || s.workMinYears !== null || s.noRequirement.includes("work")],
  ["English score", (s) => s.ieltsOverall !== null || s.noRequirement.includes("english")], ["MOI rule", (s) => s.moiAccepted !== null || s.noRequirement.includes("english")], ["Application fee", (s) => s.feeType !== null],
  ["Tuition cover", (s) => s.tuitionCoverage !== null], ["Stipend amount", (s) => s.stipendAmount !== null || s.stipendProvided === false], ["Housing", (s) => s.housing !== null], ["Travel", (s) => s.travel !== null], ["Insurance", (s) => s.insurance !== null],
  ["Spouse support", (s) => s.spouseSupport !== null], ["Supervisor rule", (s) => s.supervisorRequired !== null], ["Documents", (s) => s.documents.length > 0], ["Number of referees", (s) => s.refereesNeeded !== null],
];
export interface Completeness { known: number; total: number; percent: number; missing: string[] }
/** How many key facts are on record. It says nothing about how recently they were checked. */
export function recordCompleteness(s: S): Completeness {
  const missing = FACTS.filter(([, known]) => !known(s)).map(([l]) => l), total = FACTS.length, known = total - missing.length;
  return { known, total, percent: Math.floor((known / total) * 100), missing };
}
/** Days since a person last confirmed the record, or null if never. */
export const checkedDaysAgo = (s: S, now: Date): number | null => (s.lastVerified === null ? null : Math.max(0, Math.floor((now.getTime() - Date.parse(s.lastVerified)) / DAY)));
/** What to re-check first: never confirmed, then the oldest confirmation. Ties put the least complete record first. */
export function recheckOrder<T extends S>(list: T[]): T[] {
  const time = (s: S) => (s.verification === "unverified" || s.lastVerified === null ? 0 : Date.parse(s.lastVerified));
  return [...list].sort((a, b) => time(a) - time(b) || (a.lastVerified ?? "").localeCompare(b.lastVerified ?? "") || recordCompleteness(a).known - recordCompleteness(b).known || a.name.localeCompare(b.name));
}
/** The facts without which a record can never be called verified. */
export const verifyBlockers = (s: S): string[] => ([["deadline", s.deadlineDate], ["citizenship rule", s.citizenships], ["tuition cover", s.tuitionCoverage], ["stipend", s.stipendProvided ?? s.stipendAmount]] as const).filter(([, v]) => v === null).map(([l]) => l);
