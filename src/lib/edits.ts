import type { Scholarship } from "./types";

/** Facts a reviewer may correct in the app. Each edit needs its official source and stores the day it was read. */
type Spec = { label: string; kind: "date" | "time" | "zone" | "currency" } | { label: string; kind: "number"; min: number; max: number; whole?: boolean } | { label: string; kind: "choice"; options: string[] } | { label: string; kind: "boolean" };
const cover = ["yes", "partial", "no"];
export const EDITABLE = {
  deadlineDate: { label: "Deadline date", kind: "date" }, deadlineTime: { label: "Deadline time", kind: "time" }, deadlineTimezone: { label: "Deadline time zone", kind: "zone" },
  cgpaMin: { label: "Minimum CGPA", kind: "number", min: 0, max: 100 }, cgpaScale: { label: "CGPA scale", kind: "number", min: 1, max: 100 }, ageMax: { label: "Age limit", kind: "number", min: 16, max: 100, whole: true },
  workMinHours: { label: "Work hours needed", kind: "number", min: 0, max: 50000, whole: true }, workMinYears: { label: "Work years needed", kind: "number", min: 0, max: 50 },
  ieltsOverall: { label: "IELTS overall", kind: "number", min: 0, max: 9 }, ieltsListening: { label: "IELTS listening", kind: "number", min: 0, max: 9 }, ieltsReading: { label: "IELTS reading", kind: "number", min: 0, max: 9 }, ieltsWriting: { label: "IELTS writing", kind: "number", min: 0, max: 9 }, ieltsSpeaking: { label: "IELTS speaking", kind: "number", min: 0, max: 9 },
  moiAccepted: { label: "MOI accepted", kind: "choice", options: ["yes", "conditional", "no"] }, feeType: { label: "Application fee", kind: "choice", options: ["free", "paid", "waivable"] }, feeAmount: { label: "Fee amount", kind: "number", min: 0, max: 100000 }, feeCurrency: { label: "Fee currency", kind: "currency" },
  tuitionCoverage: { label: "Tuition covered (%)", kind: "number", min: 0, max: 100 }, stipendProvided: { label: "Stipend paid", kind: "boolean" }, stipendAmount: { label: "Stipend amount", kind: "number", min: 0, max: 100000000 }, stipendCurrency: { label: "Stipend currency", kind: "currency" }, stipendPeriod: { label: "Stipend period", kind: "choice", options: ["month", "year"] },
  housing: { label: "Housing", kind: "choice", options: cover }, travel: { label: "Travel", kind: "choice", options: cover }, insurance: { label: "Insurance", kind: "choice", options: cover }, spouseSupport: { label: "Spouse support", kind: "choice", options: cover },
  supervisorRequired: { label: "Supervisor needed first", kind: "boolean" }, refereesNeeded: { label: "Number of referees", kind: "number", min: 0, max: 10, whole: true },
} satisfies Record<string, Spec>;
export type EditableField = keyof typeof EDITABLE;
export type EditValue = string | number | boolean | null;
export const isEditable = (f: unknown): f is EditableField => typeof f === "string" && Object.hasOwn(EDITABLE, f);

/** An empty value means "Not verified" and removes the fact. */
export function parseEdit(field: EditableField, raw: string): { value: EditValue } | { error: string } {
  const spec: Spec = EDITABLE[field], t = raw.trim(), bad = (why: string) => ({ error: `${spec.label}: ${why}` });
  if (!t) return { value: null };
  if (spec.kind === "number") { const n = Number(t); return !Number.isFinite(n) || n < spec.min || n > spec.max ? bad(`enter a number from ${spec.min} to ${spec.max}.`) : spec.whole && !Number.isInteger(n) ? bad("enter a whole number.") : { value: n }; }
  if (spec.kind === "choice") return spec.options.includes(t) ? { value: t } : bad(`choose ${spec.options.join(", ")}.`);
  if (spec.kind === "boolean") return t === "yes" || t === "no" ? { value: t === "yes" } : bad("choose yes or no.");
  if (spec.kind === "date") { const d = new Date(`${t}T00:00:00Z`); return /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(t) ? { value: t } : bad("use a real date, like 2027-01-31."); }
  if (spec.kind === "time") return /^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? { value: t } : bad("use 24-hour time, like 15:00.");
  if (spec.kind === "currency") return /^[A-Z]{3}$/.test(t) ? { value: t } : bad("use a three-letter code, like EUR.");
  try { new Intl.DateTimeFormat("en", { timeZone: t }); return { value: t }; } catch { return bad("use a zone name, like Europe/Vienna."); }
}
export function officialUrl(raw: string): string | null {
  try { const u = new URL(raw.trim()); return u.protocol === "https:" && u.hostname.includes(".") && !u.username ? u.href : null; } catch { return null; }
}
export const showValue = (v: unknown): string => (v === null || v === undefined ? "Not verified" : v === true ? "yes" : v === false ? "no" : String(v));

/** One stored correction. `verification` and `lastVerified` are written together when a person confirms the whole record. */
export interface FieldEdit { scholarshipId: string; field: string; value: EditValue; previous: EditValue; sourceUrl: string; at: string }
export const EDITS_FILE = "data/edits.json";
const STAMPS = ["verification", "lastVerified"];
/** The newest edit of each field, from any number of stores. */
export function mergeEdits(...lists: FieldEdit[][]): FieldEdit[] {
  const m = new Map<string, FieldEdit>();
  for (const e of lists.flat()) { const k = `${e.scholarshipId}/${e.field}`, old = m.get(k); if (!old || old.at < e.at) m.set(k, e); }
  return [...m.values()].sort((a, b) => a.scholarshipId.localeCompare(b.scholarshipId) || a.at.localeCompare(b.at) || a.field.localeCompare(b.field));
}
export function applyEdits<T extends Pick<Scholarship, "id">>(s: T, edits: FieldEdit[]): T {
  const mine = edits.filter((e) => e.scholarshipId === s.id && (isEditable(e.field) || STAMPS.includes(e.field)));
  return mine.length ? { ...s, ...Object.fromEntries(mine.map((e) => [e.field, e.value])) } : s;
}
export function editSummary(e: FieldEdit): string {
  if (e.field === "lastVerified") return "Every fact on the record was re-read on the official page.";
  return `${isEditable(e.field) ? EDITABLE[e.field].label : e.field} changed from ${showValue(e.previous)} to ${showValue(e.value)}. Source: ${e.sourceUrl}`;
}
