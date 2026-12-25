import type { EditableField, EditValue } from "./edits";

/** A fact read by a pattern on an official page. It is shown to a reviewer and never written to a record by itself. */
export interface Reading { field: EditableField; value: EditValue; quote: string }
type Pattern = { field: EditableField; find: RegExp; value: (m: RegExpExecArray) => EditValue };

const MONTHS = "January February March April May June July August September October November December".split(" ");
const M = `(${MONTHS.join("|")})`;
const date = (d: string, month: string, y: string) => `${y}-${String(MONTHS.indexOf(month) + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
const number = (s: string) => Number(s.replace(/,/g, ""));
const pm = (h: string, m: string, half: string) => `${String((Number(h) % 12) + (/p/i.test(half) ? 12 : 0)).padStart(2, "0")}:${m}`;

const kaust: Pattern[] = [
  { field: "cgpaMin", find: /minimum permitted GPA is (\d(?:\.\d+)?) on a 4-point scale/i, value: (m) => Number(m[1]) },
  { field: "ieltsOverall", find: /\(Academic IELTS\)\s*(\d(?:\.\d)?) overall, with at least (\d(?:\.\d)?)/i, value: (m) => Number(m[1]) },
  { field: "ieltsWriting", find: /\(Academic IELTS\)\s*(\d(?:\.\d)?) overall, with at least (\d(?:\.\d)?) in all/i, value: (m) => Number(m[2]) },
];
const eiffel: Pattern[] = [{ field: "deadlineDate", find: new RegExp(`Deadline for the reception of applications by Campus France:?\\s*${M} (\\d{1,2}), (\\d{4})`, "i"), value: (m) => date(m[2], m[1], m[3]) }];
/** Only pages whose wording is regular enough to read safely. */
export const ADAPTERS: Record<string, Pattern[]> = {
  "kaust-fellowship-ms": kaust, "kaust-fellowship-phd": kaust, "eiffel-masters": eiffel, "eiffel-phd": eiffel,
  "ista-phd": [
    { field: "deadlineDate", find: new RegExp(`deadline to submit applications is ${M} (\\d{1,2}), (\\d{4})`, "i"), value: (m) => date(m[2], m[1], m[3]) },
    { field: "deadlineTime", find: new RegExp(`deadline to submit applications is ${M} \\d{1,2}, \\d{4},? (\\d{1,2}):(\\d\\d) ?([AP]M)`, "i"), value: (m) => pm(m[2], m[3], m[4]) }],
  "commonwealth-masters": [{ field: "stipendAmount", find: /Stipend \(living allowance\) at the rate of £([\d,]+) per month/i, value: (m) => number(m[1]) }],
  "si-global-professionals": [
    { field: "deadlineDate", find: new RegExp(`between \\d{1,2}\\s*[-–]\\s*(\\d{1,2}) ${M} (\\d{4})`, "i"), value: (m) => date(m[1], m[2], m[3]) },
    { field: "stipendAmount", find: /monthly allowance of SEK ([\d,]+)/i, value: (m) => number(m[1]) },
    { field: "workMinHours", find: /at least ([\d,]+) hours of work experience/i, value: (m) => number(m[1]) }],
};
/** Reads what the patterns find. A pattern that finds nothing returns nothing, never a guess. */
export function readPage(id: string, lines: string[]): Reading[] {
  const text = lines.join(" ").replace(/\s+/g, " ");
  return (ADAPTERS[id] ?? []).flatMap(({ field, find, value }) => { const m = find.exec(text); return m ? [{ field, value: value(m), quote: m[0].slice(0, 200) }] : []; });
}
export const differences = (record: object, readings: Reading[]) => readings.filter((r) => (record as Record<string, unknown>)[r.field] !== r.value);
