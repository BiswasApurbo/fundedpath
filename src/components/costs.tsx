"use client";
import Link from "next/link";
import { useState } from "react";
import { guideFor } from "@/data/country-guides";
import { trueCost, type Basis, type CostLine } from "@/lib/costs";
import { ageOn } from "@/lib/eligibility";
import { formatMoney } from "@/lib/funding";
import { makeConvert, useRates } from "@/lib/rates";
import { setCosts, useAppState } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { Chip, Client, Empty, ModuleGate, NotVerified, NumberInput, PageTitle, Select, type Tone } from "./ui";

const BASIS: Record<Basis, [Tone, string, string]> = { covered: ["mint", "Covered", "✓"], record: ["sky", "From the record", "■"], guide: ["sky", "Official visa figure", "■"], yours: ["plain", "Your figure", "✎"], unknown: ["amber", "Not verified", "?"] };
export function Costs({ all, initial }: { all: Scholarship[]; initial: string }) { return <><PageTitle title="Cost planner">What the first year really costs, including the visa and the journey.</PageTitle><Client><ModuleGate module="cost"><Planner all={all} initial={initial} /></ModuleGate></Client></>; }

function Planner({ all, initial }: { all: Scholarship[]; initial: string }) {
  const st = useAppState(), rates = useRates(), convert = makeConvert(rates);
  const [now] = useState(() => new Date());
  const list = all.filter((s) => st.settings.showDemo || !s.isDemo);
  const [id, setId] = useState(() => list.find((s) => s.id === initial)?.id ?? list.find((s) => st.apps[s.id] || st.shortlist.includes(s.id))?.id ?? "");
  const s = list.find((x) => x.id === id);
  const picker = <div className="mb-6 max-w-md"><Select label="Scholarship" value={id} onChange={setId} options={[["", "Choose a scholarship"], ...list.map((x): [string, string] => [x.id, x.name])]} /></div>;
  if (!s) return <>{picker}<Empty title="Choose a scholarship">Costs then come from its record, official visa pages and your own figures.</Empty></>;
  const own = st.costs[id], g = guideFor(s.country), t = trueCost(s, own, g, convert, st.profile.dateOfBirth ? ageOn(st.profile.dateOfBirth, now) : null);
  const money = (n: number) => { const base = formatMoney(n, t.currency), b = t.currency === "BDT" ? null : convert(n, t.currency, "BDT"); return <>{base}{b !== null && <span className="block text-xs font-normal text-muted">≈ {formatMoney(b, "BDT")}</span>}</>; };
  const set = (key: CostLine["key"], v: number | null) => setCosts(id, { [key]: v, currency: own?.currency || t.currency });
  const budget = st.profile.budget === null ? null : convert(st.profile.budget, st.profile.budgetCurrency, t.currency);
  const gap = t.netFirstYear;
  return <>{picker}<div className="grid gap-6 lg:grid-cols-[1fr_22rem]"><section className="panel" aria-labelledby="c-h"><h2 id="c-h" className="text-xl font-semibold">First year in {s.country}</h2>
    <ul className="mt-3 divide-y divide-line">{t.lines.map((l) => <li key={l.key} className="grid gap-3 py-4 sm:grid-cols-[1fr_9rem_11rem] sm:items-start"><div><p className="font-medium">{l.label}{l.once && <span className="font-normal text-muted">, once</span>}</p><p className="mt-1 text-sm"><Chip tone={BASIS[l.basis][0]} icon={BASIS[l.basis][2]}>{BASIS[l.basis][1]}</Chip></p><p className="mt-1 text-sm text-muted">{l.note}{l.sourceUrl && <> <a className="link" href={l.sourceUrl} target="_blank" rel="noreferrer">Source</a></>}</p></div><p className="font-semibold sm:text-right">{l.amount === null ? <NotVerified /> : money(l.amount)}</p>
      {l.basis === "covered" ? <span /> : <NumberInput label={`Your figure (${t.currency})`} min={0} value={own?.[l.key] ?? null} onChange={(v) => set(l.key, v)} />}</li>)}</ul>
    {!s.costCurrency && <div className="mt-3 max-w-56"><Select label="Plan in" value={t.currency} onChange={(currency) => setCosts(id, { currency })} options={[...new Set([t.currency, "USD", "EUR", "GBP", "BDT", ...(s.stipendCurrency ? [s.stipendCurrency] : [])])].map((x) => [x, x])} /><p className="mt-1 text-xs text-muted">Figures you typed are not converted when you change this.</p></div>}</section>
    <aside className="space-y-4"><div className="panel"><h2 className="font-semibold">Total</h2><dl className="mt-3 space-y-3 text-sm">
      <div className="flex justify-between gap-3"><dt>{t.firstYear === null ? "Known so far" : "First year"}</dt><dd className="text-right font-semibold">{money(t.firstYear ?? t.known)}</dd></div>
      {t.laterYears !== null && <div className="flex justify-between gap-3"><dt>Each later year</dt><dd className="text-right font-semibold">{money(t.laterYears)}</dd></div>}
      <div className="flex justify-between gap-3"><dt>Stipend you receive a year</dt><dd className="text-right font-semibold">{t.stipend === null ? <NotVerified /> : money(t.stipend)}</dd></div>
      {gap !== null && <div className="flex justify-between gap-3 border-t border-line pt-3"><dt>{gap >= 0 ? "Left after the first year" : "You need to add"}</dt><dd className={`text-right font-semibold ${gap >= 0 ? "text-mint" : "text-coral"}`}>{money(Math.abs(gap))}</dd></div>}</dl>
      {t.missing.length > 0 && <p className="mt-4 text-sm text-amber">Not a full total. Still missing: {t.missing.join(", ")}.</p>}
      {gap !== null && t.lines.some((l) => l.key === "living" && l.basis === "guide") && <p className="mt-3 text-sm text-amber">Living uses the visa minimum. Enter a real figure for the city, because you may have less left.</p>}
      {gap !== null && gap < 0 && budget !== null && <p className="mt-3 text-sm">{budget >= -gap ? "Your yearly budget covers this." : `Your budget covers ${formatMoney(budget, t.currency)} of it.`}</p>}
      {!rates && <p className="mt-3 text-sm text-muted">Exchange rates are not loaded, so some amounts cannot be converted.</p>}</div>
      <div className="panel text-sm"><h2 className="font-semibold">Part-time work</h2>{g?.work ? <p className="mt-1">{g.work.text}. <a className="link" href={g.work.source.url} target="_blank" rel="noreferrer">{g.work.source.label}</a></p> : <p className="mt-1"><NotVerified /></p>}{g?.workNote && <p className="mt-1 text-muted">{g.workNote}</p>}<p className="mt-2 text-muted">Your scholarship may forbid paid work. Do not count on wages in your plan.</p></div>
      <p className="text-xs text-muted">Verdicts use the scholarship record and your own figures only. Visa figures appear here for planning. <Link className="link" href={`/scholarships/${s.id}`}>Open the record</Link></p></aside></div></>;
}
