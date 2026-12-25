import { describe, expect, it } from "vitest";
import { COUNTRY_GUIDES, GENERAL_STEPS, guideFor } from "@/data/country-guides";
import { SCHOLARSHIPS } from "@/data/scholarships";
import { bestOffer, offerFrom, offerTotals, trueCost, type OwnCosts } from "@/lib/costs";
import { sameCurrencyOnly, type Convert } from "@/lib/eligibility";
import { estimateCost } from "@/lib/funding";
import { makeScholarship, type ScholarshipInput } from "@/lib/scholarship-defaults";
import type { Offer } from "@/lib/state-schema";
import { datedSteps, timingDate } from "@/lib/visa";

const s = (o: Partial<ScholarshipInput> = {}) => makeScholarship({ id: "x", name: "X", country: "United Kingdom", programme: "Z", degreeLevel: "MSc", sourceUrl: "https://example.com", ...o });
const own = (o: Partial<OwnCosts>): OwnCosts => ({ living: null, insurance: null, tuition: null, visa: null, travel: null, currency: "", ...o });
const uk = guideFor("United Kingdom"), half: Convert = (a, f, t) => (f === t ? a : a / 2);

describe("true cost", () => {
  it("adds every line and separates one-off costs", () => {
    const t = trueCost(s({ tuitionCoverage: 50, yearlyTuition: 8000, yearlyLiving: 9000, yearlyInsurance: 600, costCurrency: "GBP", stipendProvided: false }), own({ travel: 700 }), uk, sameCurrencyOnly);
    expect(t).toMatchObject({ currency: "GBP", firstYear: 4000 + 9000 + 600 + 558 + 700, laterYears: 13600, stipend: 0, netFirstYear: -14858, missing: [] });
  });
  it("uses official visa figures only when the record has none, and says so", () => {
    const t = trueCost(s({ tuitionCoverage: 100, insurance: "yes", travel: "yes", stipendProvided: true, stipendAmount: 20000, stipendPeriod: "year", stipendCurrency: "GBP" }), undefined, uk, sameCurrencyOnly);
    expect(t.lines.map((l) => [l.key, l.amount, l.basis])).toEqual([["tuition", 0, "covered"], ["living", 1203 * 12, "guide"], ["insurance", 0, "covered"], ["visa", 558, "guide"], ["travel", 0, "covered"]]);
    expect(t.netFirstYear).toBe(20000 - 1203 * 12 - 558);
  });
  it("never turns a missing line into a total", () => { const t = trueCost(s({ country: "Nowhere" }), own({ living: 5000 }), null, sameCurrencyOnly); expect(t).toMatchObject({ firstYear: null, laterYears: null, known: 5000, netFirstYear: null }); expect(t.missing).toHaveLength(4); });
  it("does not add amounts in another currency without a rate", () => { const x = s({ costCurrency: "USD" }); expect(trueCost(x, undefined, uk, sameCurrencyOnly).lines.find((l) => l.key === "visa")!.amount).toBeNull(); expect(trueCost(x, undefined, uk, half).lines.find((l) => l.key === "visa")!.amount).toBe(279); });
  it("asks for the user's share when something is partly covered", () => expect(trueCost(s({ travel: "partial" }), undefined, uk, sameCurrencyOnly).lines.find((l) => l.key === "travel")).toMatchObject({ amount: null, note: expect.stringContaining("Partly covered") }));
  it("uses the lower Austrian figure under 24", () => { const at = guideFor("Austria"), living = (age: number) => trueCost(s({ country: "Austria" }), undefined, at, sameCurrencyOnly, age).lines[1].amount; expect(living(23)).toBeCloseTo(722.58 * 12); expect(living(24)).toBeCloseTo(1308.39 * 12); });
  it("keeps the verdict estimate free of visa figures", () => { expect(estimateCost(s({ tuitionCoverage: 100 })).total).toBeNull(); expect(estimateCost(s({ tuitionCoverage: 0 }), { living: 10, insurance: 5, tuition: 20, currency: "EUR" })).toMatchObject({ total: 35, currency: "EUR" }); });
});
const offer = (o: Partial<Offer> = {}): Offer => ({ id: "a", name: "A", scholarshipId: "", currency: "USD", months: 24, stipendMonthly: 1500, tuitionYearly: 10000, tuitionWaived: 8000, feesYearly: 500, livingMonthly: 1000, insuranceYearly: 300, oneOff: 1200, oneOffCovered: 200, spouse: "unknown", decideBy: "", note: "", ...o });
describe("offer comparison", () => {
  it("computes yearly and total money left", () => expect(offerTotals(offer())).toEqual({ income: 18000, payable: 2800, living: 12000, yearly: 3200, oneOff: 1000, total: 5400, missing: [] }));
  it("shows a shortfall as negative", () => expect(offerTotals(offer({ stipendMonthly: 0 })).total).toBe(-30600));
  it("never pays back more than was charged", () => expect(offerTotals(offer({ tuitionWaived: 99999, oneOffCovered: 5000 }))).toMatchObject({ payable: 800, oneOff: 0 }));
  it("names gaps and gives no total", () => { const t = offerTotals(offer({ feesYearly: null, months: null })); expect(t.total).toBeNull(); expect(t.missing).toEqual(["fees still payable", "duration"]); });
  it("ranks per year of study, in one currency, and skips incomplete offers", () => {
    expect(bestOffer([offer(), offer({ id: "b", months: 12 })], sameCurrencyOnly, "USD")).toBe("a");
    expect(bestOffer([offer(), offer({ id: "b", currency: "EUR", stipendMonthly: 1600 })], half, "USD")).toBe("a");
    expect(bestOffer([offer(), offer({ id: "b", stipendMonthly: null })], sameCurrencyOnly, "USD")).toBeNull();
  });
  it("prefills only what the record states", () => { const o = offerFrom(makeScholarship(SCHOLARSHIPS.find((x) => x.id === "kaust-fellowship-ms")!), "k"); expect(o).toMatchObject({ currency: "USD", stipendMonthly: 1666.67, tuitionYearly: 0, insuranceYearly: 0, feesYearly: null, livingMonthly: null, spouse: "partial" }); });
});
describe("country guides", () => {
  it("gives every fact an https source and unique step ids", () => { for (const g of COUNTRY_GUIDES) { const ids = [...g.steps, ...GENERAL_STEPS].map((x) => x.id); expect(new Set(ids).size).toBe(ids.length); for (const x of [...g.steps, g.work, g.living, g.insurance, g.visaFee]) if (x) expect(x.source.url).toMatch(/^https:\/\//); } });
  it("computes dates across month ends", () => { expect(timingDate({ from: "start", months: -6, kind: "earliest" }, "2027-08-31", "")!.toISOString()).toContain("2027-02-28"); expect(timingDate({ from: "arrival", days: 10, kind: "latest" }, "2027-08-31", "")).toBeNull(); });
  it("orders dated steps", () => expect(datedSteps(uk!.steps, "2027-09-20", "").map((x) => x.step.id)).toEqual(["apply", "travel"]));
});
