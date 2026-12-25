"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { evaluate, gapAnalysis, verdictText, type Verdict } from "@/lib/eligibility";
import { ieltsOverall, type Profile } from "@/lib/profile";
import { makeConvert, useRates } from "@/lib/rates";
import { useAppState } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { useEvaluated } from "@/lib/use-evaluated";
import { Chip, Client, Empty, PageTitle } from "./ui";
import { VerdictChip } from "./verdict";

const VERDICTS: Verdict[] = ["Eligible", "Eligible-if", "Not eligible"];
export function EligibilityView({ all }: { all: Scholarship[] }) {
  return <><PageTitle title="Your eligibility">“Eligible” appears only when every rule is verified and met. “Eligible if” names what is missing or still to confirm.</PageTitle><Client><View all={all} /></Client></>;
}
function View({ all }: { all: Scholarship[] }) {
  const { profile, shortlist } = useAppState();
  const rows = useEvaluated(all);
  const rates = useRates();
  const [now] = useState(() => new Date());
  const list = useMemo(() => rows.map((r) => r.s), [rows]);
  const gaps = useMemo(() => gapAnalysis(profile, list, now, makeConvert(rates)), [profile, list, now, rates]);
  if (!profile.domain || !profile.degreeTarget) return <Empty title="Add your field and degree first" action={<Link className="btn btn-primary" href="/profile#field">Go to my profile</Link>}>Verdicts need at least a domain and a target degree.</Empty>;
  const inLevel = rows.filter((r) => r.s.degreeLevel === profile.degreeTarget);
  const picked = rows.filter((r) => shortlist.includes(r.s.id));
  return <div className="space-y-8">
    <section aria-labelledby="v"><h2 id="v" className="mb-3 text-xl font-semibold">Verdicts for {profile.degreeTarget === "MSc" ? "Master's" : "PhD"} scholarships</h2>
      <div className="grid gap-4 lg:grid-cols-3">{VERDICTS.map((v) => { const g = inLevel.filter((r) => r.elig.verdict === v).sort((a, b) => b.match.score - a.match.score); return <div key={v} className="panel"><p className="flex items-center justify-between"><VerdictChip v={v} /><strong className="text-2xl">{g.length}</strong></p>
        {g.length ? <ul className="mt-3 divide-y divide-line">{g.map((r) => <li key={r.s.id} className="py-3"><Link className="font-medium hover:text-mint" href={`/scholarships/${r.s.id}`}>{r.s.name}</Link><p className="mt-1 text-sm text-muted">{r.elig.summary}</p></li>)}</ul> : <p className="mt-3 text-sm text-muted">{v === "Eligible" ? "None yet. Most records still have a fact that no official page confirmed." : "None."}</p>}</div>; })}</div></section>
    <section className="panel"><h2 className="text-xl font-semibold">What would unlock more</h2><p className="mt-1 text-sm text-muted">Each line re-runs every check with that one change to your profile.</p>
      {gaps.length ? <ul className="mt-3 divide-y divide-line">{gaps.map((g) => <li key={g.id} className="py-3"><p><strong>{g.action}</strong> unlocks <strong className="text-mint">{g.unlocks.length} more</strong>.</p><ul className="mt-1 text-sm text-muted">{g.unlocks.map((u) => <li key={u.id}><Link className="link" href={`/scholarships/${u.id}`}>{u.name}</Link>: {u.from === u.to ? "settles that rule; other points stay open" : `${verdictText(u.from)} → ${verdictText(u.to)}`}</li>)}</ul></li>)}</ul> : <p className="mt-3 text-sm text-muted">No single change we model would improve a verdict. The rest depends on deadlines, citizenship or facts still to be verified.</p>}</section>
    <WhatIf profile={profile} list={list} now={now} convert={makeConvert(rates)} />
    <section className="panel"><h2 className="text-xl font-semibold">Shortlist strategy</h2><p className="mt-1 text-sm text-muted">Based on your margin above published minimums. It does not predict admission.</p>
      {picked.length === 0 ? <p className="mt-3 text-sm">Your shortlist is empty. <Link className="link" href="/scholarships">Add some scholarships</Link>.</p> : <>
        {!picked.some((r) => r.tier.tier === "Safe") && <p role="status" className="mt-3 rounded-lg bg-amber-dim p-3 text-sm text-amber">Your shortlist has no Safe option. Add at least one where every rule is verified and you clear the minimums comfortably.</p>}
        <div className="mt-4 grid gap-4 md:grid-cols-3">{(["Reach", "Match", "Safe"] as const).map((t) => <div key={t}><h3 className="mb-2 font-semibold">{t}</h3><ul className="space-y-3">{picked.filter((r) => r.tier.tier === t).map((r) => <li key={r.s.id} className="text-sm"><Link className="link" href={`/scholarships/${r.s.id}`}>{r.s.name}</Link><p className="text-muted">{r.tier.reason}.</p></li>)}</ul>{!picked.some((r) => r.tier.tier === t) && <p className="text-sm text-muted">None</p>}</div>)}</div></>}</section>
  </div>;
}
function WhatIf({ profile, list, now, convert }: { profile: Profile; list: Scholarship[]; now: Date; convert: ReturnType<typeof makeConvert> }) {
  const mods = ["listening", "reading", "writing", "speaking"] as const;
  const maxBudget = profile.budgetCurrency === "BDT" ? 5_000_000 : 50_000;
  const init = { ielts: mods.map((m) => profile.ielts[m] ?? 0), cgpa: profile.cgpa ?? 0, budget: profile.budget ?? 0 };
  const [w, setW] = useState(init);
  const cgpa = Math.min(w.cgpa, profile.cgpaScale);
  const changed = JSON.stringify(w) !== JSON.stringify(init);
  const trial: Profile = !changed ? profile : { ...profile, cgpa: w.cgpa === init.cgpa ? profile.cgpa : cgpa, budget: w.budget === init.budget ? profile.budget : w.budget,
    ielts: w.ielts.every((v, i) => v === init.ielts[i]) ? profile.ielts : { listening: w.ielts[0], reading: w.ielts[1], writing: w.ielts[2], speaking: w.ielts[3] } };
  const level = list.filter((s) => s.degreeLevel === profile.degreeTarget);
  const rows = level.map((s) => ({ s, a: evaluate(profile, s, now, convert), b: evaluate(trial, s, now, convert) }));
  const moved = rows.filter((r) => r.a.verdict !== r.b.verdict || r.a.summary !== r.b.summary);
  const slider = (label: string, value: number, max: number, step: number, set: (v: number) => void, text: string) => <label key={label} className="block text-sm"><span className="flex justify-between"><span className="font-medium">{label}</span><output>{text}</output></span><input type="range" className="mt-1 h-8 w-full accent-mint" min={0} max={max} step={step} value={value} aria-label={label} aria-valuetext={text} onChange={(e) => set(Number(e.target.value))} /></label>;
  return <section className="panel"><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xl font-semibold">What if…</h2><p className="mt-1 text-sm text-muted">Move a slider to re-check everything. Your saved profile does not change.</p></div><button className="btn" disabled={!changed} onClick={() => setW(init)}>Reset</button></div>
    <div className="mt-4 grid gap-6 lg:grid-cols-2"><div className="grid gap-3 sm:grid-cols-2">{mods.map((m, i) => slider(`IELTS ${m}`, w.ielts[i], 9, 0.5, (v) => setW({ ...w, ielts: w.ielts.map((x, j) => (j === i ? v : x)) }), w.ielts[i] ? w.ielts[i].toFixed(1) : "Not set"))}
      {slider("CGPA", cgpa, profile.cgpaScale, profile.cgpaScale === 100 ? 1 : 0.05, (v) => setW({ ...w, cgpa: v }), `${cgpa.toFixed(2)} / ${profile.cgpaScale}`)}{slider("Yearly budget", Math.min(w.budget, maxBudget), maxBudget, maxBudget / 100, (v) => setW({ ...w, budget: v }), `${profile.budgetCurrency} ${w.budget.toLocaleString("en-US")}`)}
      <p className="text-sm text-muted sm:col-span-2">IELTS overall: {ieltsOverall(trial.ielts)?.toFixed(1) ?? "not set"}</p></div>
      <div aria-live="polite"><p className="flex flex-wrap gap-2">{VERDICTS.map((v) => { const b = rows.filter((r) => r.b.verdict === v).length, d = b - rows.filter((r) => r.a.verdict === v).length; return <Chip key={v} tone={v === "Eligible" ? "mint" : v === "Eligible-if" ? "amber" : "coral"}>{verdictText(v)}: {b}{d !== 0 && ` (${d > 0 ? "+" : ""}${d})`}</Chip>; })}</p>
        {moved.length ? <ul className="mt-3 max-h-72 space-y-3 overflow-y-auto text-sm">{moved.map((r) => <li key={r.s.id}><strong>{r.s.name}</strong>: {verdictText(r.a.verdict)} → {verdictText(r.b.verdict)}<p className="text-muted">{r.b.summary}</p></li>)}</ul> : <p className="mt-3 text-sm text-muted">{changed ? "No verdict changes with these values." : "Nothing changed yet."}</p>}</div></div></section>;
}
