import { describe, expect, it } from "vitest";
import { SCHOLARSHIPS } from "@/data/scholarships";
import { acknowledge, freshMatches, matching, syncWatched, watchChanges, watchedIds } from "@/lib/alerts";
import { computeFunding } from "@/lib/funding";
import { makeScholarship, type ScholarshipInput } from "@/lib/scholarship-defaults";
import { buildSearch, describe as say, distance, fromQuery, passes, toQuery } from "@/lib/search";
import { emptyFilters, type Filters } from "@/lib/state-schema";

const now = new Date("2026-12-25T00:00:00Z");
const all = SCHOLARSHIPS.map(makeScholarship), rows = all.map((s) => ({ s, funding: computeFunding(s) }));
const mk = (o: Partial<ScholarshipInput>) => makeScholarship({ id: "x", name: "X", country: "Austria", programme: "Z", degreeLevel: "MSc", sourceUrl: "https://example.com", ...o });
const ids = (q: string, list = all) => list.filter(buildSearch(list, q).test).map((s) => s.id);
const f = (o: Partial<Filters>): Filters => ({ ...emptyFilters(), ...o });

describe("search", () => {
  it("measures typing mistakes", () => { expect(distance("hungary", "hungray")).toBe(1); expect(distance("kaust", "kaust")).toBe(0); expect(distance("stipendum", "stipendium")).toBe(1); expect(distance("a", "abcd")).toBe(3); });
  it("treats short forms and full names alike", () => {
    const list = [mk({ id: "ml", domainTags: ["ai-ml"] }), mk({ id: "comp", domainTags: ["computing"] }), mk({ id: "all", domainTags: ["all"] }), mk({ id: "sys", domainTags: ["systems"] }), mk({ id: "law", domainTags: ["law"] })];
    expect(ids("ML", list)).toEqual(["ml", "comp", "all"]); expect(ids("machine learning", list)).toEqual(ids("ml", list)); expect(ids("computer science", list)).toEqual(["ml", "comp", "all", "sys"]);
    expect(ids("uk")).toEqual(ids("United Kingdom")); expect(ids("uk").length).toBeGreaterThan(0);
  });
  it("tolerates a typo and says what it searched", () => { const s = buildSearch(all, "stipendum hungarcum"); expect(s.corrected).toEqual([["stipendum", "stipendium"], ["hungarcum", "hungaricum"]]); expect(ids("stipendum hungarcum")).toEqual(ids("stipendium hungaricum")); });
  it("never corrects a word that matches something", () => expect(buildSearch(all, "kaust").corrected).toEqual([]));
  it("returns nothing for nonsense instead of everything", () => expect(ids("qwxzvbn")).toEqual([]));
  it("understands requirements", () => { for (const id of ids("without ielts")) { const s = all.find((x) => x.id === id)!; expect(s.noRequirement.includes("english") || ["yes", "conditional"].includes(s.moiAccepted ?? "")).toBe(true); } expect(ids("phd austria")).toContain("ista-phd"); });
  it("ignores filler words and an empty query", () => { expect(ids("scholarship in the uk")).toEqual(ids("uk")); expect(ids("  ")).toHaveLength(all.length); });
});
describe("filter links", () => {
  const countries = all.map((s) => s.country);
  it("round-trips every filter", () => { for (const x of [f({}), f({ q: "ml & ai", degree: "PhD", country: "Austria", funded: true, closed: true, days: "60", sort: "deadline" }), f({ domain: "computing", moi: true, free: true, spouse: true })]) expect(fromQuery(Object.fromEntries(new URLSearchParams(toQuery(x))), countries)).toEqual(x); });
  it("ignores unknown values and needs at least one filter", () => { expect(fromQuery({ country: "<script>", days: "7", sort: "x" }, countries)).toEqual(f({})); expect(fromQuery({ utm: "1" }, countries)).toBeNull(); });
  it("names a search in words", () => { expect(say(f({ degree: "MSc", domain: "computing", funded: true }))).toBe("Master's, Computing & AI, fully funded"); expect(say(f({}))).toBe("All scholarships"); });
});
describe("saved searches and watched deadlines", () => {
  const search = { id: "s", name: "PhD", filters: f({ degree: "PhD" }), seen: [] as string[] };
  it("matches exactly what the list shows", () => { const s = buildSearch(all, ""); expect(matching(rows, search.filters, now)).toEqual(rows.filter((r) => passes(r, search.filters, s, now)).map((r) => r.s.id)); });
  it("alerts only for scholarships the user has not seen", () => {
    const seen = matching(rows, search.filters, now); expect(freshMatches([{ ...search, seen }], rows, now)).toEqual([]);
    const extra = mk({ id: "new", degreeLevel: "PhD" }); expect(freshMatches([{ ...search, seen }], [...rows, { s: extra, funding: computeFunding(extra) }], now)[0].ids).toEqual(["new"]);
  });
  it("reports a changed deadline until it is acknowledged", () => {
    const before = mk({ id: "a", deadlineDate: "2027-01-10" }), after = mk({ id: "a", deadlineDate: "2027-02-01" });
    const watched = syncWatched(["a"], [before], {}); expect(watchChanges(["a"], [before], watched)).toEqual([]);
    expect(syncWatched(["a"], [after], watched)).toBe(watched);
    expect(watchChanges(["a"], [after], watched)).toMatchObject([{ kind: "deadline", from: "2027-01-10", to: "2027-02-01" }]);
    expect(watchChanges(["a"], [after], acknowledge(after, watched))).toEqual([]);
    expect(watchChanges(["a"], [mk({ id: "a", deadlineDate: null })], watched)).toMatchObject([{ to: null }]);
  });
  it("reports a flagged source once and forgets removed entries", () => {
    const s = mk({ id: "a" }), w = syncWatched(["a"], [s], {}), flagged = { ...s, verification: "change-flagged" as const };
    expect(watchChanges(["a"], [flagged], w).map((c) => c.kind)).toEqual(["source"]); expect(watchChanges(["a"], [flagged], acknowledge(flagged, w))).toEqual([]);
    expect(syncWatched([], [s], w)).toEqual({}); expect(watchedIds({ shortlist: ["a"], apps: { a: { status: "preparing", note: "", referees: {} }, b: { status: "preparing", note: "", referees: {} } } })).toEqual(["a", "b"]);
  });
});
