import { describe, expect, it } from "vitest";
import { SCHOLARSHIPS } from "@/data/scholarships";
import { ADAPTERS, differences, readPage } from "@/lib/adapters";
import { STALE_AFTER_DAYS, isStale } from "@/lib/deadline";
import { applyEdits, EDITABLE, editSummary, mergeEdits, officialUrl, parseEdit, type EditableField, type FieldEdit } from "@/lib/edits";
import { checkedDaysAgo, recheckOrder, recordCompleteness, verifyBlockers } from "@/lib/quality";
import { makeScholarship, type ScholarshipInput } from "@/lib/scholarship-defaults";

const now = new Date("2026-12-25T12:00:00Z");
const mk = (o: Partial<ScholarshipInput> = {}) => makeScholarship({ id: "x", name: "X", country: "Austria", programme: "Z", degreeLevel: "MSc", sourceUrl: "https://example.com", ...o });
const all = SCHOLARSHIPS.map(makeScholarship), by = (id: string) => all.find((s) => s.id === id)!;

describe("stale detection", () => {
  it(`turns stale after ${STALE_AFTER_DAYS} days`, () => { expect(isStale("2026-09-26", now)).toBe(true); expect(isStale("2026-09-27", now)).toBe(false); expect(isStale(null, now)).toBe(false); });
  it("puts never confirmed first, then the oldest", () => {
    const list = [mk({ id: "new", verification: "verified", lastVerified: "2026-12-01" }), mk({ id: "old", verification: "stale", lastVerified: "2026-01-01" }), mk({ id: "never" }), mk({ id: "partly", lastVerified: "2026-12-20" })], before = list.map((s) => s.id);
    expect(recheckOrder(list).map((s) => s.id)).toEqual(["never", "partly", "old", "new"]); expect(list.map((s) => s.id)).toEqual(before);
  });
  it("counts days and says never", () => { expect(checkedDaysAgo(mk(), now)).toBeNull(); expect(checkedDaysAgo(mk({ lastVerified: "2026-12-15" }), now)).toBe(10); });
});
describe("completeness", () => {
  it("counts unknown as missing and a checked absence as known", () => {
    expect(recordCompleteness(mk())).toMatchObject({ known: 0, percent: 0 }); expect(recordCompleteness(mk({ noRequirement: ["age"] }))).toMatchObject({ known: 1 });
    expect(recordCompleteness(mk({ stipendProvided: true })).missing).toContain("Stipend amount"); expect(recordCompleteness(mk({ stipendProvided: false })).missing).not.toContain("Stipend amount");
  });
  it("never shows 100% with a gap", () => { for (const s of all) { const c = recordCompleteness(s); expect(c.percent === 100).toBe(c.missing.length === 0); expect(c.known + c.missing.length).toBe(c.total); } });
  it("agrees that every seeded verified record has its key facts", () => { for (const s of all.filter((x) => x.verification === "verified")) expect(verifyBlockers(s), s.id).toEqual([]); });
});
describe("sourced edits", () => {
  const e = (o: Partial<FieldEdit>): FieldEdit => ({ scholarshipId: "x", field: "ageMax", value: 30, previous: null, sourceUrl: "https://example.org/", at: "2026-12-25T00:00:00Z", ...o });
  it("validates every kind of value", () => {
    const ok: [EditableField, string, unknown][] = [["deadlineDate", "2027-01-31", "2027-01-31"], ["deadlineTime", "15:00", "15:00"], ["deadlineTimezone", "Europe/Vienna", "Europe/Vienna"], ["ieltsOverall", "6.5", 6.5], ["moiAccepted", "conditional", "conditional"], ["stipendProvided", "no", false], ["stipendCurrency", "EUR", "EUR"], ["cgpaMin", " ", null]];
    for (const [f, raw, value] of ok) expect(parseEdit(f, raw)).toEqual({ value });
    for (const [f, raw] of [["deadlineDate", "2027-02-30"], ["deadlineDate", "soon"], ["deadlineTime", "25:00"], ["deadlineTimezone", "Mars/Base"], ["ieltsOverall", "12"], ["ageMax", "30.5"], ["moiAccepted", "maybe"], ["stipendCurrency", "euro"], ["cgpaMin", "NaN"]] as [EditableField, string][]) expect(parseEdit(f, raw), raw).toHaveProperty("error");
  });
  it("needs an https source", () => { expect(officialUrl("https://www.kaust.edu.sa/en")).toBeTruthy(); for (const x of ["http://a.com", "javascript:alert(1)", "", "https://localhost", "https://u:p@a.com"]) expect(officialUrl(x)).toBeNull(); });
  it("keeps the newest edit and applies only known fields", () => {
    const merged = mergeEdits([e({ value: 30 })], [e({ value: 35, at: "2026-12-26T00:00:00Z" }), e({ field: "sourceUrl", value: "https://bad.example" })]);
    expect(applyEdits(mk(), merged)).toMatchObject({ ageMax: 35, sourceUrl: "https://example.com" }); const other = mk({ id: "y" }); expect(applyEdits(other, merged)).toBe(other);
  });
  it("describes an edit with both values and its source", () => expect(editSummary(e({}))).toBe("Age limit changed from Not verified to 30. Source: https://example.org/"));
});
describe("source adapters", () => {
  // Short phrases in the wording of each page, read on 2026-12-25.
  const PAGE: Record<string, string[]> = {
    "ista-phd": ["The deadline to submit applications is January 8, 2027, 3:00 PM CET"], "eiffel-masters": ["Deadline for the reception of applications by Campus France:", "January 6, 2027 included"],
    "kaust-fellowship-ms": ["The minimum permitted GPA is 3.0 on a 4-point scale", "Academic International English Language Testing System (Academic IELTS) 7 overall, with at least 6.5 in all individual sections"],
    "commonwealth-masters": ["Stipend (living allowance) at the rate of £1,712 per month"], "si-global-professionals": ["Submit your application here between 8-24 February 2027. T", "A monthly allowance of SEK 12,000", "at least 3,000 hours of work experience"],
  };
  it.each(Object.keys(PAGE))("%s agrees with the record", (id) => { const r = readPage(id, PAGE[id]); expect(r).toHaveLength(ADAPTERS[id].length); expect(differences(by(id), r)).toEqual([]); });
  it("reports a changed value and leaves the record alone", () => { const s = by("ista-phd"), before = JSON.stringify(s); expect(differences(s, readPage("ista-phd", ["The deadline to submit applications is January 15, 2027, 3:00 PM CET"]))).toMatchObject([{ field: "deadlineDate", value: "2027-01-15" }]); expect(JSON.stringify(s)).toBe(before); });
  it("returns nothing when the wording is gone", () => { for (const id of Object.keys(ADAPTERS)) expect(readPage(id, ["Page moved", "January 2027"])).toEqual([]); });
  it("covers real records and editable facts only", () => { for (const [id, ps] of Object.entries(ADAPTERS)) { expect(by(id)).toBeTruthy(); for (const x of ps) expect(EDITABLE).toHaveProperty(x.field); } });
});
