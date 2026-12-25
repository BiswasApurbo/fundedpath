import type { Coverage, Scholarship } from "./types";

export type FundingVerdict = "Fully Funded" | "Partially Funded" | "Self-Funded" | "Not verified";
export interface FundingLine { label: string; state: "covered" | "partial" | "not-covered" | "unknown"; detail: string }
export interface FundingResult { verdict: FundingVerdict; reason: string; lines: FundingLine[] }

type FundingFacts = Pick<Scholarship,
  "tuitionCoverage" | "stipendProvided" | "stipendAmount" | "stipendCurrency" | "stipendPeriod" | "stipendNote" |
  "housing" | "travel" | "insurance" | "spouseSupport" | "spouseNote" | "researchFunds">;

export function formatMoney(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

/** A stated amount implies a stipend; an explicit flag wins. */
export function hasStipend(s: Pick<Scholarship, "stipendProvided" | "stipendAmount">): boolean | null {
  if (s.stipendProvided !== null) return s.stipendProvided;
  if (s.stipendAmount !== null) return s.stipendAmount > 0;
  return null;
}

export function monthlyStipend(s: Pick<Scholarship, "stipendAmount" | "stipendPeriod">): number | null {
  if (s.stipendAmount === null || s.stipendPeriod === null) return null;
  return s.stipendPeriod === "month" ? s.stipendAmount : s.stipendAmount / 12;
}

const coverageLine = (label: string, c: Coverage | null, note?: string | null): FundingLine => ({
  label,
  state: c === null ? "unknown" : c === "yes" ? "covered" : c === "partial" ? "partial" : "not-covered",
  detail: note ?? (c === null ? "Not verified" : c === "yes" ? "Covered" : c === "partial" ? "Partly covered" : "Not covered"),
});

export function computeFunding(s: FundingFacts): FundingResult {
  const stipend = hasStipend(s);
  const t = s.tuitionCoverage;
  let stipendText = stipend === null ? "Not verified" : stipend ? "Provided; amount not verified" : "None";
  if (stipend && s.stipendAmount !== null && s.stipendCurrency && s.stipendPeriod) {
    stipendText = `${formatMoney(s.stipendAmount, s.stipendCurrency)} per ${s.stipendPeriod}`;
    if (s.stipendPeriod === "year") stipendText += ` (about ${formatMoney(s.stipendAmount / 12, s.stipendCurrency)} a month)`;
  }
  if (s.stipendNote) stipendText += `. ${s.stipendNote}`;

  const lines: FundingLine[] = [
    {
      label: "Tuition",
      state: t === null ? "unknown" : t >= 100 ? "covered" : t > 0 ? "partial" : "not-covered",
      detail: t === null ? "Not verified" : t > 0 ? `${t}% covered` : "Not covered by the scholarship",
    },
    { label: "Stipend", state: stipend === null ? "unknown" : stipend ? "covered" : "not-covered", detail: stipendText },
    coverageLine("Housing", s.housing), coverageLine("Travel", s.travel),
    coverageLine("Visa / health insurance", s.insurance),
    coverageLine("Spouse / dependents", s.spouseSupport, s.spouseNote),
    coverageLine("Research funds", s.researchFunds),
  ];

  if (t !== null && t >= 100 && stipend === true)
    return { verdict: "Fully Funded", reason: "Tuition is 100% covered and a stipend is paid.", lines };

  const anyCoverage = (t !== null && t > 0) || stipend === true ||
    [s.housing, s.travel, s.insurance].some((c) => c === "yes" || c === "partial");
  const unknown = [t === null && "tuition", stipend === null && "stipend"].filter(Boolean) as string[];

  // Unknown tuition or stipend could turn any answer into another one, so no confident verdict is given.
  if (unknown.length)
    return { verdict: "Not verified", reason: `Cannot be decided: ${unknown.join(" and ")} coverage is not verified.`, lines };
  if (anyCoverage) {
    const gaps = [t! < 100 && `tuition is covered at ${t}%`, !stipend && "no stipend is paid"].filter(Boolean).join(" and ");
    return { verdict: "Partially Funded", reason: `Some costs are covered, but ${gaps}.`, lines };
  }
  return { verdict: "Self-Funded", reason: "Neither tuition nor living costs are covered.", lines };
}

export interface CostEstimate {
  currency: string | null; total: number | null; stipendOffset: number; net: number | null; missing: string[];
  lines: { label: string; amount: number | null }[];
}

/** Yearly out-of-pocket estimate. Any missing component makes the total null rather than an undercount. */
export function estimateCost(s: Scholarship, own: { living?: number | null; insurance?: number | null; tuition?: number | null; currency?: string } = {}): CostEstimate {
  const tuition = s.tuitionCoverage !== null && s.tuitionCoverage >= 100 ? 0
    : own.tuition != null ? own.tuition
    : s.yearlyTuition === null || s.tuitionCoverage === null ? null
    : s.yearlyTuition * (1 - s.tuitionCoverage / 100);
  const lines = [
    { label: "Tuition you pay", amount: tuition },
    { label: "Living", amount: own.living ?? s.yearlyLiving },
    { label: "Insurance", amount: s.insurance === "yes" ? 0 : own.insurance ?? s.yearlyInsurance },
  ];
  const missing = lines.filter((l) => l.amount === null).map((l) => l.label.toLowerCase());
  const currency = s.costCurrency ?? (own.currency || null);
  if (!currency) missing.push("currency");
  const total = missing.length ? null : lines.reduce((a, l) => a + (l.amount ?? 0), 0);
  const monthly = monthlyStipend(s);
  const stipendOffset = monthly !== null && s.stipendCurrency === currency ? monthly * 12 : 0;
  return { currency, total, stipendOffset, net: total === null ? null : Math.max(0, total - stipendOffset), missing, lines };
}
