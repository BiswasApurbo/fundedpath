"use client";
import { GLOSSARY } from "@/lib/glossary";
import { useRates } from "@/lib/rates";
import { setSettings, useAppState, type Settings } from "@/lib/store";
import { Check, Client, PageTitle, Select } from "./ui";

const MODULES: [keyof Settings["modules"], string, string][] = [["cv", "CV builder", "Build and export a CV"], ["professors", "Professor finder", "Match faculty to your topics"], ["mail", "Mail writer", "Draft emails and track outreach"], ["cost", "Cost planner", "Yearly estimate on programmes that are not fully funded"], ["admitted", "Admitted profiles", "Self-reported examples on scholarship pages"]];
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
    <section className="panel lg:col-span-2"><h2 className="mb-3 text-xl font-semibold">Bangla explanations</h2><Check label="Explain key terms in simple Bangla" hint="Shown beside the English term." checked={s.bangla} onChange={(bangla) => setSettings({ bangla })} />
      {s.bangla && <dl className="mt-4 grid gap-4 sm:grid-cols-2">{Object.values(GLOSSARY).map((g) => <div key={g.en}><dt className="text-sm font-medium">{g.en}</dt><dd lang="bn" className="text-sm leading-relaxed text-sky">{g.bn}</dd></div>)}</dl>}</section></div>;
}
