import { describe, expect, it } from "vitest";
import { computeFunding, estimateCost } from "@/lib/funding";
import { makeScholarship, type ScholarshipInput } from "@/lib/scholarship-defaults";

const s = (o: Partial<ScholarshipInput> = {}) => makeScholarship({ id: "x", name: "X", country: "Y", programme: "Z", degreeLevel: "MSc", sourceUrl: "https://example.com", ...o });

describe("funding verdict", () => {
  it("is fully funded only with 100% tuition and a stipend", () => {
    expect(computeFunding(s({ tuitionCoverage: 100, stipendProvided: true })).verdict).toBe("Fully Funded");
    expect(computeFunding(s({ tuitionCoverage: 100, stipendProvided: false })).verdict).toBe("Partially Funded");
    expect(computeFunding(s({ tuitionCoverage: 99, stipendProvided: true })).verdict).toBe("Partially Funded");
  });
  it("treats a positive amount as a stipend and zero as none", () => {
    expect(computeFunding(s({ tuitionCoverage: 100, stipendAmount: 500 })).verdict).toBe("Fully Funded");
    expect(computeFunding(s({ tuitionCoverage: 100, stipendAmount: 0 })).verdict).toBe("Partially Funded");
  });
  it("never gives a confident verdict when tuition or stipend is unknown", () => {
    expect(computeFunding(s()).verdict).toBe("Not verified");
    expect(computeFunding(s({ tuitionCoverage: 100 })).verdict).toBe("Not verified");
    expect(computeFunding(s({ stipendProvided: true, stipendAmount: 1400 })).verdict).toBe("Not verified");
  });
  it("is self-funded when nothing is covered, and partial when only extras are", () => {
    expect(computeFunding(s({ tuitionCoverage: 0, stipendProvided: false })).verdict).toBe("Self-Funded");
    expect(computeFunding(s({ tuitionCoverage: 0, stipendProvided: false, housing: "yes" })).verdict).toBe("Partially Funded");
  });
  it("always explains itself", () => {
    const r = computeFunding(s({ tuitionCoverage: 40, stipendProvided: false }));
    expect(r.reason).toContain("40%");
    expect(r.lines.every((l) => l.detail.length > 0)).toBe(true);
    expect(r.lines.find((l) => l.label === "Housing")?.detail).toBe("Not verified");
  });
});

describe("cost estimate", () => {
  const costs = { tuitionCoverage: 50, yearlyTuition: 8000, yearlyLiving: 9000, yearlyInsurance: 600, costCurrency: "USD" };
  it("adds uncovered tuition, living and insurance", () => expect(estimateCost(s(costs)).total).toBe(13600));
  it("subtracts a same-currency stipend only", () => {
    const st = { stipendProvided: true, stipendAmount: 500, stipendPeriod: "month" as const };
    expect(estimateCost(s({ ...costs, ...st, stipendCurrency: "USD" })).net).toBe(7600);
    expect(estimateCost(s({ ...costs, ...st, stipendCurrency: "EUR" })).net).toBe(13600);
  });
  it("gives no total when a component is missing, and names it", () => {
    const e = estimateCost(s({ ...costs, yearlyLiving: null }));
    expect(e.total).toBeNull();
    expect(e.missing).toContain("living");
    expect(estimateCost(s({ ...costs, yearlyLiving: null }), { living: 1000 }).total).toBe(5600);
  });
});
