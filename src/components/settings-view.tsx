"use client";
import { GLOSSARY } from "@/lib/glossary";
import { useState } from "react";
import { useRates } from "@/lib/rates";
import { getBackups, importState, setSettings, useAppState, type Settings } from "@/lib/store";
import { Check, Client, PageTitle, Select } from "./ui";

const MODULES: [keyof Settings["modules"], string, string][] = [["cv", "CV builder", "Build and export a CV"], ["professors", "Professor finder", "Match faculty to your topics"], ["vault", "Documents", "Store documents and tick checklists automatically"], ["referees", "Referee manager", "Letters, dates and reminders"], ["statement", "Statement builder", "Outline, word targets and versions"], ["interview", "Interview practice", "Questions and your own talking points"], ["mail", "Mail writer", "Draft emails and track outreach"], ["cost", "Cost planner", "Yearly estimate on programmes that are not fully funded"], ["offers", "Offer comparison", "Compare the offers you receive"], ["visa", "Visa and departure", "Checklists per country"], ["admitted", "Admitted profiles", "Self-reported examples on scholarship pages"]];
export function SettingsView() { return <><PageTitle title="Settings">Turn off what you do not need. Nothing you saved is deleted.</PageTitle><Client><Form /></Client></>; }
function Form() {
  const { settings: s } = useAppState();
  const rates = useRates();
  return <div className="grid gap-6 lg:grid-cols-2">
    <section className="panel"><h2 className="mb-3 text-xl font-semibold">Modules</h2><div className="space-y-3">{MODULES.map(([k, l, h]) => <Check key={k} label={l} hint={h} checked={s.modules[k]} onChange={(v) => setSettings({ modules: { ...s.modules, [k]: v } })} />)}</div></section>
    <section className="panel space-y-4"><h2 className="text-xl font-semibold">Display</h2>
      <Select label="Professor match setting" value={s.strictness} onChange={(v) => setSettings({ strictness: v as Settings["strictness"] })} options={[["exact", "Domain experts only"], ["adjacent", "Adjacent fields"], ["all", "All faculty"]]} />
      <div><Select label="Show amounts in" value={s.currency} onChange={(v) => setSettings({ currency: v as Settings["currency"] })} options={[["original", "Original currency only"], ["USD", "Original and USD"], ["EUR", "Original and EUR"], ["GBP", "Original and GBP"], ["BDT", "Original and BDT"]]} /><p className="mt-1 text-xs text-muted">{rates ? <>Rates of {rates.date} from <a className="link" href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">ExchangeRate-API</a>. Approximate.</> : "Exchange rates are not loaded, so original amounts are shown."}</p></div>
      <Check label="Show demo data" hint="Adds fictional scholarships and professors, marked [Demo]." checked={s.showDemo} onChange={(showDemo) => setSettings({ showDemo })} /></section>
    <Backups />
    <section className="panel lg:col-span-2"><h2 className="mb-3 text-xl font-semibold">Bangla explanations</h2><Check label="Explain key terms in simple Bangla" hint="Shown beside the English term." checked={s.bangla} onChange={(bangla) => setSettings({ bangla })} />
      {s.bangla && <dl className="mt-4 grid gap-4 sm:grid-cols-2">{Object.values(GLOSSARY).map((g) => <div key={g.en}><dt className="text-sm font-medium">{g.en}</dt><dd lang="bn" className="text-sm leading-relaxed text-sky">{g.bn}</dd></div>)}</dl>}</section></div>;
}
function Backups() {
  const state = useAppState();
  const [msg, setMsg] = useState("");
  const list = state && getBackups();
  const save = (raw: string, at: string) => { const url = URL.createObjectURL(new Blob([raw], { type: "application/json" })); const a = document.createElement("a"); a.href = url; a.download = `fundedpath-backup-${at.slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  return <section id="backups" className="panel scroll-mt-4 lg:col-span-2"><h2 className="text-xl font-semibold">Backups</h2><p className="mt-1 text-sm text-muted">A copy is kept before every import, profile reset or repair. The last three stay in this browser. Attached files are not part of a backup.</p>
    {list.length ? <ul className="mt-3 divide-y divide-line">{list.map((b) => <li key={b.at} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><span>{b.reason}<span className="block text-muted">{new Date(b.at).toLocaleString()}</span></span><span className="flex gap-2"><button className="btn" onClick={() => save(b.raw, b.at)}>Download</button><button className="btn" onClick={() => { if (confirm("Restore this backup? Your current data is backed up first.")) setMsg(importState(b.raw, "Before restoring a backup") ?? "Backup restored."); }}>Restore</button></span></li>)}</ul> : <p className="mt-3 text-sm">No backups yet.</p>}<p role="status" className="mt-2 text-sm text-mint">{msg}</p></section>;
}
