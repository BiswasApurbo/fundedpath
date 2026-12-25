"use client";
import Link from "next/link";
import { useState } from "react";
import { countdown, deadlineInstant } from "@/lib/deadline";
import { DOMAINS, relation } from "@/lib/domains";
import { ieltsRequirement } from "@/lib/eligibility";
import { toggleCompare, toggleShortlist, useAppState } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { useEvaluated, type Evaluated } from "@/lib/use-evaluated";
import { Check, Chip, Client, Empty, FundingChip, PageTitle, Select, VerifyChip, type Tone } from "./ui";
import { VerdictChip } from "./verdict";

export function Explorer({ all }: { all: Scholarship[] }) {
  return <><PageTitle title="Scholarships">Filtered to your field by default. Every record links to its official page.</PageTitle><Client><List all={all} /></Client></>;
}
export function englishSummary(s: Scholarship): string {
  if (s.noRequirement.includes("english")) return "No test required";
  const r = ieltsRequirement(s);
  const moi = s.moiAccepted === "yes" ? "MOI accepted" : s.moiAccepted === "conditional" ? "MOI in some cases" : "";
  return [r.known ? r.text : "Minimum score not verified", moi].filter(Boolean).join(". ");
}
const FUND_RANK = { "Fully Funded": 0, "Partially Funded": 1, "Self-Funded": 2, "Not verified": 3 };
const urgency: Record<string, Tone> = { closed: "plain", urgent: "coral", soon: "amber", ok: "mint", unknown: "plain" };

function List({ all }: { all: Scholarship[] }) {
  const { profile } = useAppState();
  const rows = useEvaluated(all);
  const [now] = useState(() => new Date());
  const start = { q: "", domain: profile.domain || "any", degree: profile.degreeTarget || "any", country: "any", days: "any", sort: "match", funded: false, moi: false, free: false, spouse: false, closed: false };
  const [f, setF] = useState(start);
  const set = (patch: Partial<typeof start>) => setF({ ...f, ...patch });
  const [wide] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = rows.filter(({ s, funding }) => {
    const c = countdown(s, now);
    const hay = `${s.name} ${s.university ?? ""} ${s.country} ${s.programme}`.toLowerCase();
    return words.every((w) => hay.includes(w))
      && (f.domain === "any" || ["exact", "domain"].includes(relation(f.domain, [], s.domainTags)))
      && (f.degree === "any" || s.degreeLevel === f.degree) && (f.country === "any" || s.country === f.country)
      && (!f.funded || funding.verdict === "Fully Funded") && (!f.moi || s.moiAccepted === "yes" || s.moiAccepted === "conditional")
      && (!f.free || s.feeType === "free") && (!f.spouse || s.spouseSupport === "yes" || s.spouseSupport === "partial")
      && (f.closed || !c.closed) && (f.days === "any" || (c.days !== null && !c.closed && c.days <= Number(f.days)));
  }).sort((a, b) => {
    const time = (x: Evaluated) => { const d = deadlineInstant(x.s)?.at.getTime(); return d === undefined ? 9e15 : d < now.getTime() ? 9.1e15 : d; };
    return f.sort === "deadline" ? time(a) - time(b) : f.sort === "funding" ? FUND_RANK[a.funding.verdict] - FUND_RANK[b.funding.verdict] || time(a) - time(b) : b.match.score - a.match.score || time(a) - time(b);
  });
  const closedHidden = !f.closed && rows.some((r) => countdown(r.s, now).closed);
  return <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
    <details className="panel h-fit" open={wide}><summary className="font-semibold">Filters</summary><form className="mt-4 space-y-4" onSubmit={(e) => e.preventDefault()}>
      <div><label className="label" htmlFor="q">Search</label><input id="q" type="search" className="field" placeholder="Name, country, university" value={f.q} onChange={(e) => set({ q: e.target.value })} /></div>
      <Select label="Domain" value={f.domain} onChange={(domain) => set({ domain })} options={[["any", "Any domain"], ...DOMAINS.map((d): [string, string] => [d.id, d.label])]} />
      <Select label="Degree" value={f.degree} onChange={(degree) => set({ degree })} options={[["any", "Any degree"], ["MSc", "Master's"], ["PhD", "PhD"]]} />
      <Select label="Country" value={f.country} onChange={(country) => set({ country })} options={[["any", "Any country"], ...[...new Set(rows.map((r) => r.s.country))].sort().map((c): [string, string] => [c, c])]} />
      <Select label="Deadline" value={f.days} onChange={(days) => set({ days })} options={[["any", "Any time"], ["30", "Within 30 days"], ["60", "Within 60 days"], ["90", "Within 90 days"]]} />
      <div className="space-y-1"><Check label="Fully funded only" checked={f.funded} onChange={(funded) => set({ funded })} /><Check label="MOI accepted" checked={f.moi} onChange={(moi) => set({ moi })} hint="Includes conditional" />
        <Check label="No application fee" checked={f.free} onChange={(free) => set({ free })} /><Check label="Spouse support" checked={f.spouse} onChange={(spouse) => set({ spouse })} hint="Includes partial" /><Check label="Show closed rounds" checked={f.closed} onChange={(closed) => set({ closed })} /></div>
      <button type="button" className="btn w-full" onClick={() => setF({ ...start, domain: "any", degree: "any" })}>Clear filters</button></form></details>
    <div><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p role="status" className="text-sm text-muted">{shown.length} of {rows.length} shown{closedHidden && ". Closed rounds are hidden"}</p>
      <div className="w-44"><Select hideLabel label="Sort by" value={f.sort} onChange={(sort) => set({ sort })} options={[["match", "Best match"], ["deadline", "Deadline"], ["funding", "Funding"]]} /></div></div>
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
