"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { matching } from "@/lib/alerts";
import { countdown, deadlineInstant } from "@/lib/deadline";
import { DOMAINS } from "@/lib/domains";
import { ieltsRequirement } from "@/lib/eligibility";
import { buildSearch, describe, fromQuery, passes, toQuery } from "@/lib/search";
import { emptyFilters, toggleCompare, toggleShortlist, update, useAppState, type Filters } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { useEvaluated, type Evaluated } from "@/lib/use-evaluated";
import { Alerts } from "./alerts";
import { Check, Chip, Client, Empty, FundingChip, PageTitle, Select, VerifyChip, type Tone } from "./ui";
import { VerdictChip } from "./verdict";

export function Explorer({ all, query }: { all: Scholarship[]; query: Query }) {
  return <><PageTitle title="Scholarships">Filtered to your field by default. Every record links to its official page.</PageTitle><Alerts all={all} /><Client><List all={all} query={query} /></Client></>;
}
export function englishSummary(s: Scholarship): string {
  if (s.noRequirement.includes("english")) return "No test required";
  const r = ieltsRequirement(s);
  const moi = s.moiAccepted === "yes" ? "MOI accepted" : s.moiAccepted === "conditional" ? "MOI in some cases" : "";
  return [r.known ? r.text : "Minimum score not verified", moi].filter(Boolean).join(". ");
}
const FUND_RANK = { "Fully Funded": 0, "Partially Funded": 1, "Self-Funded": 2, "Not verified": 3 };
const urgency: Record<string, Tone> = { closed: "plain", urgent: "coral", soon: "amber", ok: "mint", unknown: "plain" };

type Query = Record<string, string | string[] | undefined>;
function List({ all, query }: { all: Scholarship[]; query: Query }) {
  const { profile, filters, searches } = useAppState();
  const rows = useEvaluated(all);
  const [now] = useState(() => new Date());
  const countries = [...new Set(rows.map((r) => r.s.country))].sort();
  const mine: Filters = { ...emptyFilters(), domain: profile.domain || "any", degree: profile.degreeTarget || "any" };
  // A shared link wins, then the last filters used here, then the profile.
  const [f, setF] = useState<Filters>(() => fromQuery(query, countries) ?? filters ?? mine);
  const [msg, setMsg] = useState("");
  const link = toQuery(f), sameAsMine = link === toQuery(mine);
  const set = (patch: Partial<Filters>) => { setF({ ...f, ...patch }); setMsg(""); };
  // Waits for a pause in typing, so saving never slows the list down.
  useEffect(() => {
    const t = setTimeout(() => {
      if (window.location.pathname !== "/scholarships") return;
      const url = sameAsMine ? "/scholarships" : `/scholarships?${link}`;
      if (window.location.pathname + window.location.search !== url) try { window.history.replaceState(null, "", url); } catch { /* the browser limits how often the address may change */ }
      update((st) => (sameAsMine ? (st.filters === null ? st : { ...st, filters: null }) : st.filters && toQuery(st.filters) === link ? st : { ...st, filters: f }));
    }, 350);
    return () => clearTimeout(t);
  }, [f, link, sameAsMine]);
  const [wide] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  const search = buildSearch(rows.map((r) => r.s), f.q);
  const saved = searches.find((x) => toQuery(x.filters) === link);
  const save = () => { const id = crypto.randomUUID(); update((st) => ({ ...st, searches: [...st.searches, { id, name: describe(f), filters: f, seen: matching(rows, f, now) }] })); setMsg("Saved. New matches will be shown here and on the home page."); };
  const share = async () => { const url = `${window.location.origin}/scholarships?${link}`; try { await navigator.clipboard.writeText(url); setMsg("Link copied. It holds your filters only."); } catch { setMsg(url); } };
  const shown = rows.filter((r) => passes(r, f, search, now)).sort((a, b) => {
    const time = (x: Evaluated) => { const d = deadlineInstant(x.s)?.at.getTime(); return d === undefined ? 9e15 : d < now.getTime() ? 9.1e15 : d; };
    return f.sort === "deadline" ? time(a) - time(b) : f.sort === "funding" ? FUND_RANK[a.funding.verdict] - FUND_RANK[b.funding.verdict] || time(a) - time(b) : b.match.score - a.match.score || time(a) - time(b);
  });
  const closedHidden = !f.closed && rows.some((r) => countdown(r.s, now).closed);
  return <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
    <details className="panel h-fit" open={wide}><summary className="font-semibold">Filters</summary><form className="mt-4 space-y-4" onSubmit={(e) => e.preventDefault()}>
      <div><label className="label" htmlFor="q">Search</label><input id="q" type="search" className="field" placeholder="ML, UK, without IELTS" value={f.q} onChange={(e) => set({ q: e.target.value })} /></div>
      <Select label="Domain" value={f.domain} onChange={(domain) => set({ domain })} options={[["any", "Any domain"], ...DOMAINS.map((d): [string, string] => [d.id, d.label])]} />
      <Select label="Degree" value={f.degree} onChange={(degree) => set({ degree })} options={[["any", "Any degree"], ["MSc", "Master's"], ["PhD", "PhD"]]} />
      <Select label="Country" value={f.country} onChange={(country) => set({ country })} options={[["any", "Any country"], ...countries.map((c): [string, string] => [c, c])]} />
      <Select label="Deadline" value={f.days} onChange={(days) => set({ days })} options={[["any", "Any time"], ["30", "Within 30 days"], ["60", "Within 60 days"], ["90", "Within 90 days"]]} />
      <div className="space-y-1"><Check label="Fully funded only" checked={f.funded} onChange={(funded) => set({ funded })} /><Check label="MOI accepted" checked={f.moi} onChange={(moi) => set({ moi })} hint="Includes conditional" />
        <Check label="No application fee" checked={f.free} onChange={(free) => set({ free })} /><Check label="Spouse support" checked={f.spouse} onChange={(spouse) => set({ spouse })} hint="Includes partial" /><Check label="Show closed rounds" checked={f.closed} onChange={(closed) => set({ closed })} /></div>
      <div className="grid gap-2"><button type="button" className="btn" onClick={() => { setF(emptyFilters()); setMsg(""); }}>Clear filters</button>{!sameAsMine && (profile.domain || profile.degreeTarget) && <button type="button" className="btn" onClick={() => { setF(mine); setMsg(""); }}>Match my profile</button>}</div></form></details>
    <div>{searches.length > 0 && <section aria-label="Saved searches" className="mb-4"><ul className="flex flex-wrap gap-2">{searches.map((x) => <li key={x.id} className="flex items-stretch overflow-hidden rounded-lg border border-line text-sm"><button className={`min-h-10 px-3 text-left hover:text-mint ${saved?.id === x.id ? "font-semibold text-mint" : ""}`} aria-pressed={saved?.id === x.id} onClick={() => { setF(x.filters); setMsg(""); }}>{x.name}</button><button className="border-l border-line px-3 text-muted hover:text-coral" aria-label={`Remove saved search: ${x.name}`} onClick={() => { update((st) => ({ ...st, searches: st.searches.filter((y) => y.id !== x.id) })); setMsg("Saved search removed."); }}><span aria-hidden>×</span></button></li>)}</ul></section>}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><p role="status" className="text-sm text-muted">{shown.length} of {rows.length} shown{closedHidden && ". Closed rounds are hidden"}</p>
      <div className="w-44"><Select hideLabel label="Sort by" value={f.sort} onChange={(sort) => set({ sort })} options={[["match", "Best match"], ["deadline", "Deadline"], ["funding", "Funding"]]} /></div></div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm"><button className="btn" disabled={Boolean(saved)} onClick={save}>{saved ? "✓ Search saved" : "Save this search"}</button><button className="btn" onClick={share}>Copy link</button><span role="status" className="text-mint">{msg}</span></div>
      {(search.corrected.length > 0 || search.meanings.length > 0) && <p className="mb-4 text-sm text-muted">{search.corrected.map(([a, b]) => `No result for “${a}”, so showing “${b}”. `)}{search.meanings.map(([a, b]) => (a.toLowerCase() === b.toLowerCase() ? "" : `“${a}” is read as ${b}. `))}</p>}
      {shown.length ? <ul className="grid gap-4 xl:grid-cols-2">{shown.map((r) => <Card key={r.s.id} r={r} now={now} />)}</ul> : <Empty title="No scholarship matches these filters">Filters for MOI, fee and spouse support show only records where that fact is verified. Try removing one.</Empty>}
    </div></div>;
}
function Card({ r: { s, elig, funding, match }, now }: { r: Evaluated; now: Date }) {
  const { shortlist, compare, profile } = useAppState();
  const c = countdown(s, now);
  const inCompare = compare.includes(s.id);
  return <li className="panel flex flex-col gap-3">
    <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold leading-snug"><Link className="hover:text-mint" href={`/scholarships/${s.id}`}>{s.name}</Link></h2><p className="text-sm text-muted">{s.degreeLevel === "MSc" ? "Master's" : "PhD"}, {s.country}</p></div>
      <p className="shrink-0 text-right"><strong className="block text-2xl leading-none text-mint">{match.score}</strong><span className="text-xs text-muted">match</span></p></div>
    <div className="flex flex-wrap gap-2">{profile.domain && <VerdictChip v={elig.verdict} />}<FundingChip verdict={funding.verdict} /><Chip tone={urgency[c.urgency]}>{c.label}</Chip></div>
    <p className="text-sm">{profile.domain ? elig.summary : "Set up your profile to see your verdict."}</p>
    <p className="text-sm text-muted">English: {englishSummary(s)}</p>
    <details className="text-sm"><summary className="text-muted hover:text-text">Why {match.score}?</summary><ul className="mt-2 space-y-1 text-muted">{match.reasons.map((x) => <li key={x.text}>{x.points}/{x.max}: {x.text}</li>)}</ul></details>
    <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3">
      <button className="btn" aria-pressed={shortlist.includes(s.id)} onClick={() => toggleShortlist(s.id)}>{shortlist.includes(s.id) ? "✓ Shortlisted" : "Shortlist"}</button>
      <button className="btn" aria-pressed={inCompare} disabled={!inCompare && compare.length >= 3} title={!inCompare && compare.length >= 3 ? "You can compare up to 3" : undefined} onClick={() => toggleCompare(s.id)}>{inCompare ? "✓ Comparing" : "Compare"}</button>
      <span className="ml-auto"><VerifyChip status={s.verification} /></span></div>
    <p className="text-xs text-muted"><a className="link" href={s.sourceUrl} target="_blank" rel="noreferrer">Official source</a>, {s.lastVerified ? `last verified ${s.lastVerified}` : "not yet verified directly"}</p>
  </li>;
}
