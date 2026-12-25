import type { Amount, CountryGuide } from "../data/country-guides";
import type { Convert } from "./eligibility";
import { monthlyStipend } from "./funding";
import type { AppState, Offer } from "./state-schema";
import type { Coverage, Scholarship } from "./types";

export type OwnCosts = AppState["costs"][string];
/** covered: the scholarship pays. record: from the scholarship's source. guide: an official visa figure. yours: typed by the user. */
export type Basis = "covered" | "record" | "guide" | "yours" | "unknown";
export interface CostLine { key: "tuition" | "living" | "insurance" | "visa" | "travel"; label: string; amount: number | null; once: boolean; basis: Basis; note: string; sourceUrl?: string }
export interface TrueCost { currency: string; lines: CostLine[]; missing: string[]; known: number; firstYear: number | null; laterYears: number | null; stipend: number | null; stipendKnown: boolean; netFirstYear: number | null }

export const costCurrency = (s: Scholarship, own: OwnCosts | undefined, g: CountryGuide | null) => s.costCurrency ?? (own?.currency || null) ?? g?.living?.currency ?? g?.visaFee?.currency ?? s.stipendCurrency ?? "USD";

/** First-year and later-year cost. A missing line keeps the total unknown, and the known part is still shown. */
export function trueCost(s: Scholarship, own: OwnCosts | undefined, g: CountryGuide | null, convert: Convert, age: number | null = null): TrueCost {
  const currency = costCurrency(s, own, g), lines: CostLine[] = [];
  const add = (key: CostLine["key"], label: string, once: boolean, options: ([number | null, Basis, string, string?] | null)[]) => {
    const hit = options.find((o) => o && o[0] !== null);
    lines.push({ key, label, once, amount: hit ? hit[0] : null, basis: hit ? hit[1] : "unknown", note: hit ? hit[2] : options.find((o) => o?.[2])?.[2] ?? "", sourceUrl: hit?.[3] });
  };
  const fromGuide = (a: Amount | null | undefined, times: number): [number | null, Basis, string, string] | null => (a ? [((v) => (v === null ? null : v * times))(convert(a.amount, a.currency, currency)), "guide", a.note, a.source.url] : null);
  const paid = (c: Coverage | null): [number, Basis, string] | null => (c === "yes" ? [0, "covered", "Covered by the scholarship"] : null);
  const partly = (c: Coverage | null): [null, Basis, string] | null => (c === "partial" ? [null, "unknown", "Partly covered. Enter the part you pay"] : null);
  const cover = s.tuitionCoverage;
  add("tuition", "Tuition and fees", false, [cover !== null && cover >= 100 ? [0, "covered", "Covered by the scholarship"] : null, own?.tuition != null ? [own.tuition, "yours", "Your figure"] : null,
    s.yearlyTuition !== null && cover !== null ? [s.yearlyTuition * (1 - cover / 100), "record", s.costNote ?? "From the scholarship record"] : null]);
  const living = age !== null && age < 24 && g?.livingUnder24 ? g.livingUnder24 : g?.living;
  const minimum = fromGuide(living, 12);
  add("living", "Living", false, [own?.living != null ? [own.living, "yours", "Your figure"] : null, s.yearlyLiving !== null ? [s.yearlyLiving, "record", "From the scholarship record"] : null,
    minimum ? [minimum[0], "guide", `The minimum that visa rules ask you to show, times 12. Real costs can be higher. ${living!.note}`, minimum[3]] : null,
    s.housing === "yes" ? [null, "unknown", "Housing is covered, so enter living costs without rent"] : null]);
  add("insurance", "Health insurance", false, [paid(s.insurance), own?.insurance != null ? [own.insurance, "yours", "Your figure"] : null, s.yearlyInsurance !== null ? [s.yearlyInsurance, "record", "From the scholarship record"] : null, fromGuide(g?.insurance, 1), partly(s.insurance)]);
  add("visa", "Visa or permit fee", true, [own?.visa != null ? [own.visa, "yours", "Your figure"] : null, fromGuide(g?.visaFee, 1)]);
  add("travel", "Travel there", true, [paid(s.travel), own?.travel != null ? [own.travel, "yours", "Your figure"] : null, partly(s.travel)]);
  const sum = (x: CostLine[]) => x.reduce((a, l) => a + (l.amount ?? 0), 0);
  const missing = lines.filter((l) => l.amount === null).map((l) => l.label.toLowerCase()), yearly = lines.filter((l) => !l.once);
  const month = monthlyStipend(s);
  const stipend = month !== null && s.stipendCurrency ? convert(month * 12, s.stipendCurrency, currency) : s.stipendProvided === false ? 0 : null;
  const firstYear = missing.length ? null : sum(lines);
  return { currency, lines, missing, known: sum(lines), firstYear, laterYears: yearly.some((l) => l.amount === null) ? null : sum(yearly), stipend, stipendKnown: stipend !== null, netFirstYear: firstYear === null || stipend === null ? null : stipend - firstYear };
}

export interface OfferTotals { income: number | null; payable: number | null; living: number | null; yearly: number | null; oneOff: number | null; total: number | null; missing: string[] }
/** Money left (positive) or needed (negative). Unknown inputs are named and never counted as zero. */
export function offerTotals(o: Offer): OfferTotals {
  const missing: string[] = [];
  const get = (v: number | null, label: string) => { if (v === null) missing.push(label); return v; };
  const income = o.stipendMonthly === null ? get(null, "stipend") : o.stipendMonthly * 12;
  const tuition = get(o.tuitionYearly, "tuition"), waived = tuition === 0 ? 0 : get(o.tuitionWaived, "tuition waived");
  const fees = get(o.feesYearly, "fees still payable"), insurance = get(o.insuranceYearly, "insurance");
  const living = o.livingMonthly === null ? get(null, "living costs") : o.livingMonthly * 12;
  const once = get(o.oneOff, "visa and travel"), onceBack = once === 0 ? 0 : get(o.oneOffCovered, "visa and travel covered"), months = get(o.months, "duration");
  const payable = tuition === null || waived === null || fees === null || insurance === null ? null : Math.max(0, tuition - waived) + fees + insurance;
  const yearly = income === null || payable === null || living === null ? null : income - payable - living;
  const oneOff = once === null || onceBack === null ? null : Math.max(0, once - onceBack);
  return { income, payable, living, yearly, oneOff, total: yearly === null || oneOff === null || months === null ? null : yearly * (months / 12) - oneOff, missing };
}
/** The offer that leaves the most money per year of study. Offers with gaps, or without an exchange rate, are left out. */
export function bestOffer(offers: Offer[], convert: Convert, to: string): string | null {
  const v = offers.flatMap((o) => { const t = offerTotals(o); const x = t.total === null || !o.months ? null : convert((t.total * 12) / o.months, o.currency, to); return x === null ? [] : [{ id: o.id, x }]; }).sort((a, b) => b.x - a.x);
  return v.length < 2 || v[0].x === v[1].x ? null : v[0].id;
}
export const offerFrom = (s: Scholarship, id: string): Offer => {
  const free = s.tuitionCoverage !== null && s.tuitionCoverage >= 100;
  return { id, name: s.name, scholarshipId: s.id, currency: s.stipendCurrency ?? s.costCurrency ?? "USD", months: null, stipendMonthly: s.stipendProvided === false ? 0 : ((m) => (m === null ? null : Math.round(m * 100) / 100))(monthlyStipend(s)),
    tuitionYearly: free ? 0 : s.costCurrency === s.stipendCurrency ? s.yearlyTuition : null, tuitionWaived: free ? 0 : null, feesYearly: null, livingMonthly: null, insuranceYearly: s.insurance === "yes" ? 0 : null, oneOff: null, oneOffCovered: null, spouse: s.spouseSupport ?? "unknown", decideBy: "", note: "" };
};
