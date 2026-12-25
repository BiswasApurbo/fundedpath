"use client";
import type { Eligibility, RuleStatus, Verdict } from "@/lib/eligibility";
import { Chip, type Tone } from "./ui";

const V: Record<Verdict, [Tone, string]> = { Eligible: ["mint", "✓"], "Eligible-if": ["amber", "!"], "Not eligible": ["coral", "×"] };
export const VerdictChip = ({ v }: { v: Verdict }) => <Chip tone={V[v][0]} icon={V[v][1]}><span className="sr-only">Verdict: </span>{v === "Eligible-if" ? "Eligible if…" : v}</Chip>;
const R: Record<RuleStatus, [Tone, string, string]> = { pass: ["mint", "Met", "✓"], fail: ["coral", "Blocks you", "×"], missing: ["amber", "To do", "!"], unknown: ["plain", "Not verified", "?"] };
export function RuleList({ e }: { e: Eligibility }) {
  const order: RuleStatus[] = ["fail", "missing", "unknown", "pass"];
  return <ul aria-label="Reasons for this verdict" className="divide-y divide-line">{[...e.rules].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status)).map((r) =>
    <li key={r.rule} className="grid gap-1 py-3 sm:grid-cols-[6.5rem_9rem_1fr] sm:gap-3"><span><Chip tone={R[r.status][0]} icon={R[r.status][2]}>{R[r.status][1]}</Chip></span><span className="text-sm font-medium">{r.label}</span><span className="text-sm text-muted">{r.reason}</span></li>)}</ul>;
}
