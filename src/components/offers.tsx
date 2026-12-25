"use client";
import { useState } from "react";
import { bestOffer, offerFrom, offerTotals } from "@/lib/costs";
import { DAY, formatDate } from "@/lib/deadline";
import { formatMoney } from "@/lib/funding";
import { makeConvert, useRates } from "@/lib/rates";
import { setApp, update, useAppState, type Offer } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { Chip, Client, Empty, Input, ModuleGate, NumberInput, PageTitle, Select } from "./ui";

export function Offers({ all }: { all: Scholarship[] }) { return <><PageTitle title="Compare offers">Enter what each offer letter says. Totals appear when nothing important is missing.</PageTitle><Client><ModuleGate module="offers"><Board all={all} /></ModuleGate></Client></>; }
const SPOUSE = { unknown: "Not stated", yes: "Included", partial: "Partial", no: "None" };

function Board({ all }: { all: Scholarship[] }) {
  const st = useAppState(), rates = useRates(), convert = makeConvert(rates);
  const [now] = useState(() => new Date());
  const [pick, setPick] = useState("");
  const list = all.filter((s) => (st.settings.showDemo || !s.isDemo) && !st.offers.some((o) => o.scholarshipId === s.id));
  const common = st.settings.currency === "original" ? "USD" : st.settings.currency;
  const add = () => { const s = all.find((x) => x.id === pick), id = crypto.randomUUID();
    const blank: Offer = { id, name: "New offer", scholarshipId: "", currency: "USD", months: null, stipendMonthly: null, tuitionYearly: null, tuitionWaived: null, feesYearly: null, livingMonthly: null, insuranceYearly: null, oneOff: null, oneOffCovered: null, spouse: "unknown", decideBy: "", note: "" };
    update((x) => ({ ...x, offers: [...x.offers, s ? offerFrom(s, id) : blank] })); if (s && st.apps[s.id]) setApp(s.id, { status: "offer" }); setPick(""); };
  const best = bestOffer(st.offers, convert, common), totals = st.offers.map(offerTotals);
  const both = (n: number | null, o: Offer, sign = false) => { if (n === null) return <span className="italic text-muted">Incomplete</span>; const c = o.currency === common ? null : convert(n, o.currency, common); const f = (v: number, cur: string) => `${sign && v < 0 ? "− " : ""}${formatMoney(Math.abs(v), cur)}`; return <span className={sign ? (n < 0 ? "text-coral" : "text-mint") : ""}>{f(n, o.currency)}{c !== null && <span className="block text-xs text-muted">≈ {f(c, common)}</span>}</span>; };
  const rows: [string, (o: Offer, i: number) => React.ReactNode][] = [
    ["Duration", (o) => (o.months ? `${o.months} months` : "Not entered")], ["Stipend a year", (o, i) => both(totals[i].income, o)], ["Tuition, fees and insurance you pay a year", (o, i) => both(totals[i].payable, o)], ["Living costs a year", (o, i) => both(totals[i].living, o)],
    ["Left or needed a year", (o, i) => both(totals[i].yearly, o, true)], ["Visa and travel you pay", (o, i) => both(totals[i].oneOff, o)], ["Left or needed in total", (o, i) => <strong>{both(totals[i].total, o, true)}</strong>], ["Spouse support", (o) => SPOUSE[o.spouse]],
    ["Decide by", (o) => { if (!o.decideBy) return "Not entered"; const d = Math.floor((Date.parse(`${o.decideBy}T23:59:59Z`) - now.getTime()) / DAY); return <>{formatDate(o.decideBy)} <Chip tone={d < 0 ? "coral" : d <= 7 ? "amber" : "mint"} icon={d < 0 ? "×" : d <= 7 ? "!" : "✓"}>{d < 0 ? "Passed" : `${d} ${d === 1 ? "day" : "days"} left`}</Chip></>; }],
  ];
  return <><div className="mb-6 flex max-w-xl flex-wrap items-end gap-3"><div className="min-w-56 flex-1"><Select label="Add an offer" value={pick} onChange={setPick} options={[["", "Start empty"], ...list.map((s): [string, string] => [s.id, s.name])]} /></div><button className="btn btn-primary" onClick={add}>Add offer</button></div>
    {!st.offers.length ? <Empty title="No offers yet">When you receive one, add it here. Known facts from the scholarship record are filled in, and you complete the rest from your letter.</Empty> : <>
      <div className="relative overflow-x-auto rounded-xl border border-line" tabIndex={0} role="region" aria-label="Offer comparison"><table className="w-full min-w-xl bg-panel text-sm"><thead><tr><th className="w-44 p-3 text-left text-muted">Compared</th>{st.offers.map((o) => <th key={o.id} scope="col" className="p-3 text-left align-top">{o.name}{best === o.id && <span className="mt-1 block"><Chip tone="mint" icon="★">Most money left per year</Chip></span>}</th>)}</tr></thead>
        <tbody>{rows.map(([label, f]) => <tr key={label} className="border-t border-line align-top"><th scope="row" className="p-3 text-left font-medium">{label}</th>{st.offers.map((o, i) => <td key={o.id} className="p-3">{f(o, i)}</td>)}</tr>)}</tbody></table></div>
      <p className="mt-2 text-xs text-muted">Money is one part of the choice. Supervision, the degree and the place are not in this table.</p>
      <ul className="mt-6 grid gap-4 lg:grid-cols-2">{st.offers.map((o, i) => <OfferForm key={o.id} o={o} missing={totals[i].missing} />)}</ul></>}</>;
}
function OfferForm({ o, missing }: { o: Offer; missing: string[] }) {
  const set = (patch: Partial<Offer>) => update((s) => ({ ...s, offers: s.offers.map((x) => (x.id === o.id ? { ...x, ...patch } : x)) }));
  const n = (key: "months" | "stipendMonthly" | "tuitionYearly" | "tuitionWaived" | "feesYearly" | "livingMonthly" | "insuranceYearly" | "oneOff" | "oneOffCovered", label: string, hint?: string) => <NumberInput key={key} label={label} min={0} value={o[key]} hint={hint} onChange={(v) => set({ [key]: v })} />;
  return <li className="panel"><h2 className="font-semibold">{o.name}</h2>{missing.length > 0 && <p className="mt-1 text-sm text-amber">Still needed for a total: {missing.join(", ")}. Enter 0 if there is none.</p>}
    <div className="mt-3 grid gap-3 sm:grid-cols-2"><Input label="Name" value={o.name} onChange={(name) => set({ name })} /><Select label="Currency" value={o.currency} onChange={(currency) => set({ currency })} options={[...new Set([o.currency, "USD", "EUR", "GBP", "BDT", "HUF", "SEK", "JPY", "CNY", "CAD", "AUD"])].map((c) => [c, c])} />
      {n("months", "Funded months")}{n("stipendMonthly", "Stipend a month")}{n("tuitionYearly", "Tuition a year")}{n("tuitionWaived", "Tuition waived a year")}{n("feesYearly", "Fees still payable a year")}{n("insuranceYearly", "Insurance you pay a year")}{n("livingMonthly", "Living costs a month", "Your own estimate for that city")}{n("oneOff", "Visa and travel, once")}{n("oneOffCovered", "Visa and travel they pay")}
      <Select label="Spouse support" value={o.spouse} onChange={(v) => set({ spouse: v as Offer["spouse"] })} options={Object.entries(SPOUSE) as [string, string][]} /><Input label="Decide by" type="date" value={o.decideBy} onChange={(decideBy) => set({ decideBy })} /><Input label="Note" value={o.note} onChange={(note) => set({ note })} /></div>
    <button className="btn mt-4" onClick={() => { if (confirm(`Remove the offer “${o.name}”?`)) update((s) => ({ ...s, offers: s.offers.filter((x) => x.id !== o.id) })); }}>Remove offer</button></li>;
}
