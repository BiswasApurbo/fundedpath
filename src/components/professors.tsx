"use client";
import Link from "next/link";
import { useState } from "react";
import { tagLabel } from "@/lib/domains";
import { matchProfessor, passesStrictness, publishedRecently, type Strictness } from "@/lib/professor-match";
import { OUTREACH_STATUSES, setOutreach, setSettings, useAppState, type AppState } from "@/lib/store";
import type { Paper, Professor } from "@/lib/types";
import { Check, Chip, Client, Empty, ModuleGate, PageTitle, Select } from "./ui";

export const STATUS_LABEL: Record<(typeof OUTREACH_STATUSES)[number], string> = { "not-contacted": "Not contacted", drafted: "Drafted", emailed: "Emailed", "replied-positive": "Positive reply", "replied-negative": "Declined", "no-reply": "No reply" };
export function Professors({ profs, oneOnly }: { profs: Professor[]; oneOnly: string[] }) {
  return <><PageTitle title="Professors">A small list, checked by hand on official faculty pages. Papers come from OpenAlex, which sometimes assigns a paper to the wrong person, so read a paper before you mention it.</PageTitle><Client><ModuleGate module="professors"><List profs={profs} oneOnly={oneOnly} /></ModuleGate></Client></>;
}
const DIAL: [Strictness, string, string][] = [["exact", "Domain experts only", "Shares one of your sub-fields"], ["adjacent", "Adjacent fields", "Also your wider domain and related fields"], ["all", "All faculty", "Everyone in the list"]];

function List({ profs, oneOnly }: { profs: Professor[]; oneOnly: string[] }) {
  const { profile, settings, outreach } = useAppState();
  const [now] = useState(() => new Date());
  const [f, setF] = useState({ country: "any", uni: "any", recent: false, lab: false });
  const [fresh, setFresh] = useState<Record<string, Paper[]>>({});
  const visible = profs.filter((p) => settings.showDemo || !p.isDemo);
  if (!profile.domain) return <Empty title="Add your field first" action={<Link className="btn btn-primary" href="/profile#field">Go to my profile</Link>}>Matching needs your domain and sub-fields.</Empty>;
  const rows = visible.map((p) => ({ ...p, papers: fresh[p.id] ?? p.papers })).map((p) => ({ p, m: matchProfessor(profile, p, now) }))
    .filter(({ p, m }) => passesStrictness(m, settings.strictness) && (f.country === "any" || p.country === f.country) && (f.uni === "any" || p.university === f.uni) && (!f.recent || publishedRecently(p, now)) && (!f.lab || p.labUrl))
    .sort((a, b) => b.m.score - a.m.score);
  const opts = (k: "country" | "university"): [string, string][] => [...new Set(visible.map((p) => p[k]))].sort().map((x) => [x, x]);
  return <div className="space-y-5"><div className="panel space-y-4">
    <fieldset><legend className="label">How close should the match be?</legend><div className="grid gap-2 sm:grid-cols-3">{DIAL.map(([v, l, h]) => <label key={v} className={`cursor-pointer rounded-lg border p-3 text-sm has-focus-visible:outline-2 has-focus-visible:outline-mint ${settings.strictness === v ? "border-mint bg-mint-dim" : "border-line"}`}><input type="radio" name="strict" className="sr-only" checked={settings.strictness === v} onChange={() => setSettings({ strictness: v })} /><span className="font-medium">{l}</span><span className="block text-xs text-muted">{h}</span></label>)}</div></fieldset>
    <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4"><Select label="University" value={f.uni} onChange={(uni) => setF({ ...f, uni })} options={[["any", "Any university"], ...opts("university")]} /><Select label="Country" value={f.country} onChange={(country) => setF({ ...f, country })} options={[["any", "Any country"], ...opts("country")]} />
      <Check label="Published in the last 2 years" checked={f.recent} onChange={(recent) => setF({ ...f, recent })} /><Check label="Has a lab page" checked={f.lab} onChange={(lab) => setF({ ...f, lab })} /></div></div>
    <p role="status" className="text-sm text-muted">{rows.length} of {visible.length} shown</p>
    {rows.length === 0 ? <Empty title="No professor matches">Widen the match setting or clear a filter. This first version lists faculty from two institutes only, mostly in computing.</Empty> : <ul className="grid gap-4 lg:grid-cols-2">{rows.map(({ p, m }) => <Card key={p.id} p={p} m={m} o={outreach[p.id]} oneOnly={oneOnly.includes(p.university)} onPapers={(x) => setFresh((s) => ({ ...s, [p.id]: x }))} />)}</ul>}
  </div>;
}
function Card({ p, m, o, oneOnly, onPapers }: { p: Professor; m: ReturnType<typeof matchProfessor>; o?: AppState["outreach"][string]; oneOnly: boolean; onPapers: (p: Paper[]) => void }) {
  const { settings } = useAppState();
  const [msg, setMsg] = useState("");
  const load = async () => {
    setMsg("Loading from OpenAlex…");
    const j = await fetch(`/api/papers?author=${p.openAlexId}`).then((r) => r.json()).catch(() => ({ error: "OpenAlex could not be reached." }));
    if (j.papers?.length) { onPapers(j.papers); setMsg(`Loaded ${j.papers.length} recent papers.`); } else setMsg(j.error ? `${j.error} Showing saved papers.` : "No newer papers found. Showing saved papers.");
  };
  return <li className="panel flex flex-col gap-3"><div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">{p.name}</h2><p className="text-sm text-muted">{p.department}. {p.university}, {p.country}.</p></div><p className="text-right"><strong className="block text-2xl leading-none text-mint">{m.score}</strong><span className="text-xs text-muted">match</span></p></div>
    <p className="flex flex-wrap gap-2">{p.tags.map((t) => <Chip key={t}>{tagLabel(t)}</Chip>)}</p>
    <ul className="space-y-1 text-sm">{m.reasons.map((r) => <li key={r.text}><span className="text-muted">{r.points}/{r.max}</span> {r.text}</li>)}</ul>
    {oneOnly && <p className="rounded-lg bg-amber-dim p-3 text-sm text-amber">This university has a programme that lets you contact only one supervisor.</p>}
    <details className="text-sm"><summary>Recent papers ({p.papers.length})</summary><ul className="mt-2 space-y-2">{p.papers.map((x) => <li key={x.url}><a className="link" href={x.url} target="_blank" rel="noreferrer">{x.title}</a> <span className="text-muted">({x.year})</span></li>)}</ul>{p.openAlexId && <button className="btn mt-3" onClick={load}>Get latest from OpenAlex</button>}<p role="status" className="mt-2 text-muted">{msg}</p></details>
    <p className="text-sm"><a className="link" href={p.profileUrl} target="_blank" rel="noreferrer">Official profile</a>. {p.email ? <>Email listed there: <span className="break-all">{p.email}</span></> : <span className="text-muted">No email publicly listed</span>}. <span className="text-muted">{p.lastVerified ? `Verified ${p.lastVerified}` : "Not verified"}.</span></p>
    <div className="mt-auto flex flex-wrap items-end gap-3 border-t border-line pt-3"><div className="w-44"><Select label="Outreach status" value={o?.status ?? "not-contacted"} onChange={(v) => setOutreach(p.id, { status: v as (typeof OUTREACH_STATUSES)[number] })} options={OUTREACH_STATUSES.map((x) => [x, STATUS_LABEL[x]])} /></div>{settings.modules.mail && <Link className="btn" href={`/mail?professor=${p.id}`}>Draft email</Link>}</div></li>;
}
