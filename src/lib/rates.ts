"use client";
import { useEffect, useState } from "react";
import type { Convert } from "./eligibility";
import { formatMoney } from "./funding";
import { useAppState } from "./store";

export interface Rates { base: string; date: string; rates: Record<string, number> }
export const makeConvert = (r: Rates | null): Convert => (amount, from, to) => {
  if (from === to) return amount;
  const a = r?.rates[from], b = r?.rates[to];
  return a && b ? (amount / a) * b : null;
};
let cached: Promise<Rates | null> | null = null;
export function useRates() {
  const [rates, setRates] = useState<Rates | null>(null);
  useEffect(() => {
    let live = true;
    cached ??= fetch("/api/rates").then((r) => (r.ok ? r.json() : null)).catch(() => null);
    cached.then((r) => { if (!r) cached = null; if (live) setRates(r); });
    return () => { live = false; };
  }, []);
  return rates;
}
/** Original amount, followed by the chosen display currency when a rate is available. */
export function useMoney() {
  const { settings } = useAppState();
  const rates = useRates();
  return (amount: number, currency: string) => {
    const base = formatMoney(amount, currency);
    if (settings.currency === "original" || settings.currency === currency) return base;
    const c = makeConvert(rates)(amount, currency, settings.currency);
    return c === null ? base : `${base} (≈ ${formatMoney(c, settings.currency)})`;
  };
}
