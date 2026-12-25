"use client";
import { useState } from "react";
import { COUNTRY_GUIDES, GENERAL_STEPS, GUIDE_DATE, guideFor, type Stage } from "@/data/country-guides";
import { formatDate } from "@/lib/deadline";
import { formatMoney } from "@/lib/funding";
import { update, useAppState, type AppState } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { datedSteps, timingDate } from "@/lib/visa";
import { Check, Client, Input, ModuleGate, NotVerified, PageTitle, Select } from "./ui";

const EMPTY: AppState["visa"][string] = { done: [], start: "", arrival: "" };
const STAGES: Stage[] = ["Before you apply", "Visa application", "After you arrive"];
export function Visa({ all }: { all: Scholarship[] }) { return <><PageTitle title="Visa and departure">What to do after you accept an offer. Rules change, so confirm each one with the embassy.</PageTitle><Client><ModuleGate module="visa"><Guide all={all} /></ModuleGate></Client></>; }

function Guide({ all }: { all: Scholarship[] }) {
  const st = useAppState();
  const countries = [...new Set([...COUNTRY_GUIDES.map((g) => g.country), ...all.filter((s) => !s.isDemo && !s.country.startsWith("Multiple")).map((s) => s.country)])].sort();
  const [country, setCountry] = useState(() => { const o = all.find((s) => st.apps[s.id]?.status === "offer") ?? all.find((s) => st.apps[s.id]); return o && countries.includes(o.country) ? o.country : countries[0]; });
  const g = guideFor(country), w = st.visa[country] ?? EMPTY;
  const set = (patch: Partial<typeof w>) => update((x) => ({ ...x, visa: { ...x.visa, [country]: { ...(x.visa[country] ?? EMPTY), ...patch } } }));
  const toggle = (id: string, on: boolean) => set({ done: on ? [...w.done, id] : w.done.filter((x) => x !== id) });
  const total = (g?.steps.length ?? 0) + GENERAL_STEPS.length, done = [...(g?.steps ?? []), ...GENERAL_STEPS].filter((s) => w.done.includes(s.id)).length;
  const dates = g ? datedSteps(g.steps, w.start, w.arrival) : [];
  return <><div className="mb-6 grid max-w-3xl gap-3 sm:grid-cols-3"><Select label="Country" value={country} onChange={setCountry} options={countries.map((c) => [c, c])} /><Input label="Course starts" type="date" value={w.start} onChange={(start) => set({ start })} /><Input label="You arrive" type="date" value={w.arrival} onChange={(arrival) => set({ arrival })} /></div>
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]"><div className="space-y-6"><p role="status" className="text-sm text-muted">{done} of {total} done</p>
      {!g && <p className="rounded-lg bg-amber-dim p-4 text-sm text-amber">We have not verified visa rules for {country}. Only general guidance is shown. Use the website of its embassy.</p>}
      {STAGES.map((stage) => <section key={stage} className="panel"><h2 className="text-lg font-semibold">{stage}</h2>
        {g && g.steps.some((s) => s.stage === stage) && <ul className="mt-3 space-y-3">{g.steps.filter((s) => s.stage === stage).map((s) => { const at = s.timing && timingDate(s.timing, w.start, w.arrival); return <li key={s.id}><Check label={s.text} checked={w.done.includes(s.id)} onChange={(on) => toggle(s.id, on)} /><p className="pl-8 text-xs text-muted">{at && <strong className="text-amber">{s.timing!.kind === "earliest" ? "Not before" : s.timing!.approx ? "By about" : "By"} {formatDate(at)}. </strong>}Source: <a className="link" href={s.source.url} target="_blank" rel="noreferrer">{s.source.label}</a>{!s.source.dated && ", page shows no date"}</p></li>; })}</ul>}
        <h3 className="mt-4 text-sm font-medium text-muted">General guidance, verify officially</h3><ul className="mt-2 space-y-2">{GENERAL_STEPS.filter((s) => s.stage === stage).map((s) => <li key={s.id}><Check label={s.text} checked={w.done.includes(s.id)} onChange={(on) => toggle(s.id, on)} /></li>)}</ul></section>)}</div>
      <aside className="space-y-4">{dates.length > 0 && <div className="panel"><h2 className="font-semibold">Your dates</h2><ul className="mt-2 space-y-2 text-sm">{dates.map((d) => <li key={d.step.id}><strong>{formatDate(d.at)}</strong> <span className="text-muted">({d.kind === "earliest" ? "earliest" : "latest"})</span><span className="block text-muted">{d.step.text}</span></li>)}</ul></div>}
        <div className="panel text-sm"><h2 className="font-semibold">Money and work</h2><dl className="mt-2 space-y-3">{([["Visa or permit fee", g?.visaFee, ""], ["Money to show for living", g?.living, " a month"]] as const).map(([l, a, per]) => <div key={l}><dt className="font-medium">{l}</dt><dd className="text-muted">{a ? <>{formatMoney(a.amount, a.currency)}{per}. {a.note}. <a className="link" href={a.source.url} target="_blank" rel="noreferrer">{a.source.label}</a>{!a.source.dated && ", page shows no date"}</> : <NotVerified />}</dd></div>)}
          <div><dt className="font-medium">Part-time work</dt><dd className="text-muted">{g?.work ? <>{g.work.text}. <a className="link" href={g.work.source.url} target="_blank" rel="noreferrer">{g.work.source.label}</a></> : <NotVerified />} {g?.workNote}</dd></div></dl><p className="mt-3 text-xs text-muted">Read on {GUIDE_DATE}.</p></div></aside></div></>;
}
