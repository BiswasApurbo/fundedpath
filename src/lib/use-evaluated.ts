"use client";
import { useMemo, useState } from "react";
import { classify, evaluate, matchScore } from "./eligibility";
import { computeFunding } from "./funding";
import { makeConvert, useRates } from "./rates";
import { useAppState } from "./store";
import type { Scholarship } from "./types";

/** Every scholarship the user should see, with its computed results. */
export function useEvaluated(all: Scholarship[]) {
  const { profile, settings, costs } = useAppState();
  const rates = useRates();
  const [now] = useState(() => new Date());
  return useMemo(() => {
    const convert = makeConvert(rates);
    return all.filter((s) => settings.showDemo || !s.isDemo).map((s) => {
      const elig = evaluate(profile, s, now, convert, costs[s.id]);
      return { s, elig, funding: computeFunding(s), match: matchScore(profile, s, elig), tier: classify(profile, s, elig) };
    });
  }, [all, profile, settings.showDemo, costs, rates, now]);
}
export type Evaluated = ReturnType<typeof useEvaluated>[number];
