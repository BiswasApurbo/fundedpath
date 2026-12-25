import { describe, expect, it } from "vitest";
import { SCHOLARSHIPS } from "@/data/scholarships";
import { DEMO_SCHOLARSHIPS } from "@/data/demo";
import { classify, evaluate, gapAnalysis, matchScore, type RuleId } from "@/lib/eligibility";
import { demoProfile, emptyProfile, ieltsOverall, workTotals, type Profile } from "@/lib/profile";
import { makeScholarship, type ScholarshipInput } from "@/lib/scholarship-defaults";

const now = new Date("2026-12-25T00:00:00Z");
const base: ScholarshipInput = {
  id: "x", name: "X", country: "Y", programme: "Z", degreeLevel: "MSc", sourceUrl: "https://example.com", domainTags: ["computing"],
  citizenships: ["all"], requiredDegree: "bachelor", requiredBackground: ["computing"], cgpaMin: 3, cgpaScale: 4, noRequirement: ["age", "work"],
  ieltsOverall: 6.5, ieltsListening: 6, ieltsReading: 6, ieltsWriting: 6, ieltsSpeaking: 6, moiAccepted: "no", scoreAfterDeadline: "no",
  tuitionCoverage: 100, stipendProvided: true, deadlineDate: "2027-03-01",
};
const s = (o: Partial<ScholarshipInput> = {}) => makeScholarship({ ...base, ...o });
const bands = (l: number, r: number, w: number, sp: number) => ({ listening: l, reading: r, writing: w, speaking: sp });
const p = (o: Partial<Profile> = {}): Profile => ({ ...emptyProfile(), citizenship: "Bangladesh", domain: "computing", degreeTarget: "MSc", highestDegree: "bachelor", cgpa: 3.5, cgpaScale: 4, dateOfBirth: "2000-06-01", ielts: bands(7, 7, 6.5, 6.5), ...o });
const rule = (pr: Profile, sc = s(), id: RuleId = "english") => evaluate(pr, sc, now).rules.find((r) => r.rule === id)!;

describe("IELTS", () => {
  it("rounds overall bands the official way", () => {
    expect(ieltsOverall(bands(6.5, 6.5, 5, 7))).toBe(6.5); // 6.25
    expect(ieltsOverall(bands(4, 3.5, 4, 4))).toBe(4); // 3.875
    expect(ieltsOverall(bands(6.5, 6.5, 5.5, 6))).toBe(6); // 6.125
    expect(ieltsOverall({ ...bands(7, 7, 7, 7), writing: null })).toBeNull();
  });
  it("blocks on one weak module even when overall passes, and names it", () => {
    const e = evaluate(p({ ielts: bands(8, 8, 5.5, 7) }), s(), now);
    expect(e.verdict).toBe("Not eligible");
    expect(e.blocking.map((b) => b.rule)).toEqual(["english"]);
    expect(e.summary).toContain("writing 5.5 is below 6.0");
    expect(e.summary).not.toContain("overall");
  });
  it("accepts MOI instead of IELTS only where it is accepted", () => {
    const moi = p({ ielts: emptyProfile().ielts, moiAvailable: true });
    expect(evaluate(moi, s({ moiAccepted: "yes" }), now).verdict).toBe("Eligible");
    expect(evaluate(moi, s({ moiAccepted: "conditional" }), now).verdict).toBe("Eligible-if");
    expect(rule(moi).status).toBe("missing");
    expect(rule(moi).reason).toContain("Take IELTS");
  });
  it("lets a score follow after the deadline", () => {
    const e = evaluate(p({ ielts: bands(6, 6, 5, 6) }), s({ scoreAfterDeadline: "yes" }), now);
    expect(e.verdict).toBe("Eligible-if");
    expect(e.summary).toContain("after the deadline");
    expect(rule(p({ ielts: emptyProfile().ielts }), s({ scoreAfterDeadline: "yes" })).reason).toContain("after the deadline");
  });
  it("does not pass a partly known requirement", () => expect(rule(p(), s({ ieltsWriting: null })).status).toBe("unknown"));
});

describe("other rules", () => {
  it("restricts by citizenship, including exclusions", () => {
    expect(rule(p(), s({ citizenships: ["India"] }), "citizenship").status).toBe("fail");
    expect(rule(p(), s({ citizenships: ["Bangladesh"] }), "citizenship").status).toBe("pass");
    expect(rule(p({ citizenship: "France" }), s({ excludedCitizenships: ["France"] }), "citizenship").status).toBe("fail");
  });
  it("converts CGPA scales and refuses close calls", () => {
    expect(rule(p({ cgpa: 9, cgpaScale: 10 }), s(), "cgpa").status).toBe("pass");
    expect(rule(p({ cgpa: 5, cgpaScale: 10 }), s(), "cgpa").status).toBe("fail");
    expect(rule(p({ cgpa: 7.6, cgpaScale: 10 }), s(), "cgpa").status).toBe("unknown");
    expect(rule(p({ cgpa: 3 }), s(), "cgpa").status).toBe("pass");
    expect(rule(p({ cgpa: 2.99 }), s(), "cgpa").status).toBe("fail");
    expect(rule(p({ cgpa: 4.5, cgpaScale: 4 }), s(), "cgpa").status).toBe("missing");
  });
  it("checks age on the reference date", () => {
    const limited = s({ noRequirement: ["work"], ageMax: 26, ageRefDate: "2027-06-01" });
    expect(rule(p({ dateOfBirth: "2000-06-02" }), limited, "age").status).toBe("pass");
    expect(rule(p({ dateOfBirth: "2000-06-01" }), limited, "age").status).toBe("fail");
    expect(rule(p({ dateOfBirth: "" }), limited, "age").status).toBe("missing");
  });
  it("counts work hours without counting overlapping months twice as years", () => {
    const job = { title: "", organisation: "", start: "2025-01", end: "2025-12", hoursPerWeek: 20, summary: "" };
    expect(workTotals({ experience: [job, job] }, now)).toMatchObject({ hours: 2080, years: 1 });
    expect(rule(p({ experience: [job] }), s({ noRequirement: ["age"], workMinHours: 3000 }), "work").status).toBe("fail");
    expect(rule(p({ experience: [{ ...job, hoursPerWeek: null }] }), s({ noRequirement: ["age"], workMinHours: 3000 }), "work").status).toBe("missing");
  });
  it("flags unsupported spouse and a budget below cost", () => {
    expect(rule(p({ needsSpouseSupport: true }), s({ spouseSupport: "no" }), "spouse").status).toBe("missing");
    expect(evaluate(p({ needsSpouseSupport: true }), s({ spouseSupport: "no" }), now).verdict).toBe("Eligible-if");
    const self = s({ tuitionCoverage: 0, stipendProvided: false, yearlyTuition: 10000, yearlyLiving: 5000, yearlyInsurance: 0, costCurrency: "USD" });
    const low = rule(p({ budget: 9000 }), self, "budget");
    expect(low).toMatchObject({ status: "missing" });
    expect(low.reason).toContain("USD 6,000 more");
    expect(rule(p({ budget: 15000 }), self, "budget").status).toBe("pass");
    expect(rule(p({ budget: 15000, budgetCurrency: "BDT" }), self, "budget").status).toBe("unknown");
  });
  it("closes past rounds", () => expect(evaluate(p(), s({ deadlineDate: "2026-10-20" }), now).blocking[0].rule).toBe("deadline"));
  it("lets a final-year student through conditionally", () => {
    expect(rule(p({ highestDegree: "none", finalYear: true }), s(), "degree").status).toBe("missing");
    expect(rule(p({ highestDegree: "none" }), s({ requiredDegree: "master" }), "degree").status).toBe("fail");
  });
});

describe("honesty", () => {
  it("is Eligible only when every rule passes", () => expect(evaluate(p(), s(), now).verdict).toBe("Eligible"));
  it("never says Eligible when any fact is unknown", () => {
    const unknowns: Partial<ScholarshipInput>[] = [{ citizenships: null }, { requiredDegree: null }, { requiredBackground: null }, { cgpaMin: null }, { deadlineDate: null }, { tuitionCoverage: null }, { stipendProvided: null }, { noRequirement: ["age"] }, { noRequirement: ["work"] },
      { ieltsOverall: null, ieltsListening: null, ieltsReading: null, ieltsWriting: null, ieltsSpeaking: null }];
    for (const u of unknowns) {
      const e = evaluate(p(), s(u), now);
      expect(e.verdict, JSON.stringify(u)).toBe("Eligible-if");
      expect(e.unknown).toHaveLength(1);
    }
  });
  it("gives every verdict a clean reason for every seed record and profile", () => {
    for (const pr of [emptyProfile(), demoProfile(), p({ needsSpouseSupport: true, degreeTarget: "PhD" })])
      for (const rec of [...SCHOLARSHIPS, ...DEMO_SCHOLARSHIPS].map(makeScholarship)) {
        const e = evaluate(pr, rec, now), m = matchScore(pr, rec, e), c = classify(pr, rec, e);
        const words = [e.summary, c.reason, ...e.rules.map((r) => r.reason), ...m.reasons.map((r) => r.text)];
        for (const w of words) { expect(w.length).toBeGreaterThan(3); expect(w).not.toMatch(/NaN|undefined|null|Invalid/); }
        expect(m.score).toBeGreaterThanOrEqual(0); expect(m.score).toBeLessThanOrEqual(100);
      }
  });
});

describe("strategy", () => {
  it("classifies by margin", () => {
    const tier = (pr: Profile, sc = s()) => classify(pr, sc, evaluate(pr, sc, now)).tier;
    expect(tier(p({ cgpa: 3.8, ielts: bands(7.5, 7.5, 7, 7) }))).toBe("Safe");
    expect(tier(p({ cgpa: 3.1 }))).toBe("Match");
    expect(tier(p(), s({ citizenships: null }))).toBe("Reach");
    expect(tier(p({ cgpa: 2 }))).toBe("Reach");
  });
  it("match reasons add up to the score", () => {
    const m = matchScore(p({ subfields: ["nlp"] }), s({ domainTags: ["nlp"] }), evaluate(p(), s(), now));
    expect(m.reasons[0]).toMatchObject({ points: 35, max: 35 });
    expect(m.reasons[0].text).toContain("Natural language processing");
    expect(m.score).toBe(Math.round((m.reasons.reduce((a, r) => a + r.points, 0) / m.reasons.reduce((a, r) => a + r.max, 0)) * 100));
  });
  it("finds what each improvement unlocks and lists nothing useless", () => {
    const weak = p({ ielts: bands(7, 7, 5.5, 6.5) });
    const g = gapAnalysis(weak, [s(), s({ id: "closed", deadlineDate: "2026-01-01" })], now);
    expect(g.find((x) => x.id === "ielts-6.5")?.unlocks).toEqual([{ id: "x", name: "X", from: "Not eligible", to: "Eligible" }]);
    expect(g.every((x) => x.unlocks.length > 0)).toBe(true);
    expect(gapAnalysis(p(), [s()], now)).toEqual([]);
  });
});
