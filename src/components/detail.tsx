"use client";
import Link from "next/link";
import { recordCompleteness } from "@/lib/quality";
import { useMemo, useState } from "react";
import { countdown, formatDate, lastSafeStart } from "@/lib/deadline";
import { checklist, isDone } from "@/lib/documents";
import { tagLabel } from "@/lib/domains";
import { classify, evaluate, matchScore, needsEnglishTest } from "@/lib/eligibility";
import { computeFunding, estimateCost } from "@/lib/funding";
import { ieltsOverall } from "@/lib/profile";
import { makeConvert, useMoney, useRates } from "@/lib/rates";
import { setApp, toggleCompare, toggleShortlist, setCosts, useAppState } from "@/lib/store";
import type { Conditional, Scholarship, YesNo } from "@/lib/types";
import { Checklist } from "./documents";
import { Chip, Client, Explain, FundingChip, NotVerified, NumberInput, VerifyChip } from "./ui";
import { RefreshButton } from "./refresh-button";
import { RuleList, VerdictChip } from "./verdict";

const RESULT: Record<string, string> = { baseline: "saved for the first time", unchanged: "no change", changed: "changed", unreachable: "could not be reached" };
const yn = (v: Conditional | YesNo | null) => (v === null ? <NotVerified /> : { yes: "Yes", no: "No", conditional: "In some cases" }[v]);
const Row = ({ label, children }: { label: React.ReactNode; children: React.ReactNode }) => <div className="grid gap-1 border-b border-line py-3 last:border-0 sm:grid-cols-[13rem_1fr] sm:gap-4"><dt className="text-sm font-medium">{label}</dt><dd className="text-sm text-muted">{children}</dd></div>;
const H = ({ children }: { children: React.ReactNode }) => <h2 className="mb-2 text-xl font-semibold">{children}</h2>;

export function Detail({ s }: { s: Scholarship }) {
  return <article>
    <p className="mb-3 text-sm"><Link className="link" href="/scholarships">All scholarships</Link></p>
    <h1 className="max-w-3xl text-3xl font-bold tracking-tight">{s.name}</h1>
    <p className="mt-2 text-muted">{s.programme}. {s.university ? `${s.university}, ` : ""}{s.country}.</p>
    <div className="mt-6"><Client><Body s={s} /></Client></div>
  </article>;
}
function Body({ s }: { s: Scholarship }) {
  const st = useAppState();
  const { profile, settings } = st;
  const rates = useRates();
  const money = useMoney();
  const [now] = useState(() => new Date());
  const own = st.costs[s.id];
  const elig = useMemo(() => evaluate(profile, s, now, makeConvert(rates), own), [profile, s, now, rates, own]);
  const funding = computeFunding(s), match = matchScore(profile, s, elig), tier = classify(profile, s, elig), c = countdown(s, now);
  const safe = lastSafeStart(s, now, needsEnglishTest(elig));
  const ticked = checklist(s, st, now).filter(isDone);
  const color = { covered: "bg-mint", partial: "bg-sky", "not-covered": "bg-coral", unknown: "bg-line" };
  const words = { covered: "Covered", partial: "Partial", "not-covered": "Not covered", unknown: "Not verified" };
  const cost = estimateCost(s, own), known = recordCompleteness(s);
  const setCost = (patch: Partial<{ living: number | null; insurance: number | null }>) => setCosts(s.id, patch);
  return <div className="grid gap-6 lg:grid-cols-[1fr_20rem]"><div className="min-w-0 space-y-6">
    {s.verificationNote && <p className="rounded-lg border border-amber/40 bg-amber-dim p-4 text-sm text-amber">{s.verificationNote}</p>}
    {s.verification === "change-flagged" && <p className="rounded-lg bg-coral-dim p-4 text-sm text-coral">The official page changed since we last verified it. Read it before relying on anything here.</p>}
    <section className="panel"><div className="mb-3 flex flex-wrap items-center gap-3"><h2 className="text-xl font-semibold">Can you apply?</h2>{profile.domain && <VerdictChip v={elig.verdict} />}</div>
      {profile.domain ? <><p className="mb-2">{elig.summary}</p><RuleList e={elig} /></> : <p className="text-muted"><Link className="link" href="/profile">Set up your profile</Link> to get a verdict with reasons.</p>}</section>
    <section className="panel"><div className="mb-3 flex flex-wrap items-center gap-3"><h2 className="text-xl font-semibold">Funding</h2><FundingChip verdict={funding.verdict} /></div><p className="text-sm text-muted">{funding.reason}</p><Explain term="funded" />
      <div className="mt-4 flex h-3 gap-1" aria-hidden>{funding.lines.map((l) => <span key={l.label} className={`flex-1 rounded ${color[l.state]}`} />)}</div>
      <ul className="mt-3 divide-y divide-line">{funding.lines.map((l) => <li key={l.label} className="grid gap-1 py-2.5 text-sm sm:grid-cols-[11rem_7rem_1fr]"><span className="font-medium">{l.label}</span><span className="flex items-center gap-2"><span aria-hidden className={`size-2.5 rounded-full ${color[l.state]}`} />{words[l.state]}</span><span className="text-muted">{l.detail === words[l.state] ? "" : l.detail}{l.label === "Stipend" && s.stipendAmount !== null && s.stipendCurrency && settings.currency !== "original" && ` ${money(s.stipendAmount, s.stipendCurrency)}`}</span></li>)}</ul>
      <Explain term="stipend" />
      <p className="mt-3 text-sm">Application fee: {s.feeType === null ? <NotVerified /> : s.feeType === "free" ? "Free" : `${s.feeAmount !== null && s.feeCurrency ? money(s.feeAmount, s.feeCurrency) : "Paid"}${s.feeType === "waivable" ? ", waiver possible" : ""}`}{s.feeNote && <span className="text-muted">. {s.feeNote}</span>}</p></section>
    {settings.modules.cost && funding.verdict !== "Fully Funded" && <section className="panel"><H>What it could cost you per year</H><p className="mb-3 text-sm text-muted">An estimate, not a quote. {s.costNote}</p>
      <ul className="divide-y divide-line text-sm">{cost.lines.map((l) => <li key={l.label} className="flex justify-between py-2"><span>{l.label}</span><span>{l.amount === null || !cost.currency ? <NotVerified /> : money(l.amount, cost.currency)}</span></li>)}
        {cost.stipendOffset > 0 && cost.currency && <li className="flex justify-between py-2"><span>Stipend you receive</span><span>− {money(cost.stipendOffset, cost.currency)}</span></li>}
        <li className="flex justify-between py-2 font-semibold"><span>Estimated total for you</span><span>{cost.net === null || !cost.currency ? "Cannot be estimated yet" : money(cost.net, cost.currency)}</span></li></ul>
      {cost.currency && <div className="mt-4 grid gap-4 sm:grid-cols-2"><NumberInput label={`Your own living cost figure (${cost.currency} a year)`} min={0} value={own?.living ?? null} onChange={(living) => setCost({ living })} hint="Used instead of ours for the estimate and your verdict." /><NumberInput label={`Your own insurance figure (${cost.currency} a year)`} min={0} value={own?.insurance ?? null} onChange={(insurance) => setCost({ insurance })} /></div>}<Link className="link mt-4 inline-block text-sm" href={`/costs?scholarship=${s.id}`}>Plan the full cost, with visa and travel</Link></section>}
    <section className="panel"><H>English proof</H>
      <div className="relative overflow-x-auto"><table className="w-full min-w-md text-sm"><caption className="sr-only">IELTS minimums and your scores</caption><thead><tr className="text-left text-muted"><th className="py-2 font-medium">IELTS</th>{["Overall", "Listening", "Reading", "Writing", "Speaking"].map((h) => <th key={h} className="py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody><tr className="border-t border-line"><th className="py-2 text-left font-medium">Minimum</th>{[s.ieltsOverall, s.ieltsListening, s.ieltsReading, s.ieltsWriting, s.ieltsSpeaking].map((v, i) => <td key={i} className="py-2">{v !== null ? v.toFixed(1) : s.noRequirement.includes("english") ? "None" : <NotVerified />}</td>)}</tr>
        {ieltsOverall(profile.ielts) !== null && <tr className="border-t border-line"><th className="py-2 text-left font-medium">You</th>{[ieltsOverall(profile.ielts), profile.ielts.listening, profile.ielts.reading, profile.ielts.writing, profile.ielts.speaking].map((v, i) => { const min = [s.ieltsOverall, s.ieltsListening, s.ieltsReading, s.ieltsWriting, s.ieltsSpeaking][i]; const low = min !== null && v! < min; return <td key={i} className={`py-2 ${min === null ? "" : low ? "text-coral" : "text-mint"}`}>{v!.toFixed(1)}{low && <span className="block text-xs">too low</span>}</td>; })}</tr>}</tbody></table></div>
      <dl className="mt-2"><Row label="TOEFL alternative">{s.toeflAlternative ?? <NotVerified />}</Row><Row label={<>MOI accepted<Explain term="moi" /></>}>{yn(s.moiAccepted)}{s.moiNote && `. ${s.moiNote}`}</Row><Row label="English-medium degree accepted">{yn(s.englishDegreeAccepted)}</Row><Row label="Score after the deadline">{yn(s.scoreAfterDeadline)}</Row>{s.englishNote && <Row label="Note">{s.englishNote}</Row>}</dl></section>
    <section className="panel"><H>Programme rules</H><dl>
      <Row label={<>Study type<Explain term="thesis" /></>}>{s.studyMode === null ? <NotVerified /> : { thesis: "Thesis-based", coursework: "Coursework", either: "Thesis or coursework" }[s.studyMode]}</Row>
      <Row label="Fields">{s.domainTags.map(tagLabel).join(", ")}</Row>
      <Row label={<>Contact a supervisor first<Explain term="supervisor" /></>}>{s.supervisorRequired === null ? <NotVerified /> : s.supervisorRequired ? "Required" : "Not required"}</Row>
      <Row label="One supervisor only">{s.oneSupervisorOnly === null ? <NotVerified /> : s.oneSupervisorOnly ? "Yes. Contact only one professor at this university." : "No such rule"}</Row>
      <Row label="Referees">{s.refereesNeeded === null ? <NotVerified /> : `${s.refereesNeeded} needed`}{s.refereesWhen && `. ${s.refereesWhen}`}</Row>
      <Row label="Eligible citizenships">{s.citizenships === null ? <NotVerified /> : s.citizenships.includes("all") ? `All${s.excludedCitizenships.length ? ` except ${s.excludedCitizenships.join(", ")}` : ""}` : <details><summary>{s.citizenships.length} countries</summary><p className="mt-2">{[...s.citizenships].sort().join(", ")}</p></details>}</Row></dl></section>
    {settings.modules.admitted && <section className="panel"><H>Admitted profiles</H>{s.admitted.length ? <ul className="space-y-3">{s.admitted.map((a, i) => <li key={i} className="rounded-lg border border-line p-3 text-sm"><Chip tone="amber">Self-reported, unverified</Chip>{a.isDemo && <> <Chip>Demo</Chip></>}<p className="mt-2">{a.degree}. CGPA {a.cgpaRange}. English: {a.englishScore}. Publications: {a.publications ?? "not stated"}. {a.outcome}, {a.year}.</p>{a.sourceUrl && <a className="link" href={a.sourceUrl}>Source</a>}</li>)}</ul> : <p className="text-sm text-muted">None recorded. We add a profile only when it has a public source, and it is always labelled self-reported.</p>}</section>}
    <section className="panel"><H>Source and history</H><p className="flex flex-wrap items-center gap-2 text-sm"><VerifyChip status={s.verification} /> {s.lastVerified ? `Last verified ${s.lastVerified}` : "Not yet verified directly"}{`. ${known.known} of ${known.total} key facts on record`}{s.source?.lastCheckedAt && `. Source checked ${new Date(s.source.lastCheckedAt).toLocaleString()}: ${RESULT[s.source.lastResult ?? ""] ?? "no result"}`}</p>
      <ul className="mt-3 space-y-1 text-sm">{[s.sourceUrl, ...s.extraSourceUrls].map((u) => <li key={u}><a className="link break-all" href={u} target="_blank" rel="noreferrer">{u}</a></li>)}</ul>
      {!s.isDemo && <div className="mt-4"><RefreshButton id={s.id} label="Check this source now" /></div>}
      <ul className="mt-4 space-y-1 border-t border-line pt-3 text-sm text-muted">{s.history.map((h, i) => <li key={i}>{h.at.slice(0, 10)}: {h.summary}</li>)}</ul></section>
  </div>
  <aside className="order-first space-y-4 lg:order-none"><div className="panel space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
    <div><p className={`font-display text-2xl font-bold ${c.urgency === "urgent" ? "text-coral" : c.urgency === "soon" ? "text-amber" : ""}`}>{c.label}</p>
      <p className="text-sm text-muted">{s.deadlineDate ? `${formatDate(s.deadlineDate)}${s.deadlineTime ? `, ${s.deadlineTime} ${s.deadlineTimezone}` : ". No closing time is published, so apply at least a day early"}. ` : ""}{s.deadlineNote}</p></div>
    {safe && !c.closed && <div className="text-sm"><p className="font-medium">Last safe start: {formatDate(safe.date)}</p>{safe.passed && <p className="text-coral">This has passed. You can still apply, but time is short.</p>}<Explain term="safestart" /><details className="text-muted"><summary>Our estimate: {safe.leadDays} days of work</summary><ul className="mt-1">{safe.parts.map((x) => <li key={x.label}>{x.label}: {x.days} days</li>)}</ul></details></div>}
    {profile.domain && <div className="text-sm lg:hidden"><VerdictChip v={elig.verdict} /><p className="mt-1">{elig.summary}</p></div>}
    {profile.domain && <p className="text-sm"><strong>{tier.tier}</strong>, match {match.score}/100. <span className="text-muted">{tier.reason}.</span></p>}
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">{s.portalUrl && <a className="btn btn-primary col-span-full" href={s.portalUrl} target="_blank" rel="noreferrer">Open application portal</a>}
      <button className="btn" aria-pressed={st.shortlist.includes(s.id)} onClick={() => toggleShortlist(s.id)}>{st.shortlist.includes(s.id) ? "✓ Shortlisted" : "Shortlist"}</button>
      {st.apps[s.id] ? <Link className="btn" href="/tracker">Tracked: {st.apps[s.id].status}</Link> : <button className="btn" onClick={() => setApp(s.id, {})}>Track this application</button>}
      <button className="btn" aria-pressed={st.compare.includes(s.id)} disabled={!st.compare.includes(s.id) && st.compare.length >= 3} onClick={() => toggleCompare(s.id)}>{st.compare.includes(s.id) ? "✓ Comparing" : st.compare.length >= 3 ? "Compare list is full" : "Add to compare"}</button>
      {settings.modules.mail && <Link className="btn" href={`/mail?scholarship=${s.id}`}>Draft supervisor email</Link>}{settings.modules.cv && <Link className="btn" href={`/cv?scholarship=${s.id}`}>Tailor CV for this</Link>}{settings.modules.statement && <Link className="btn" href={`/statement?scholarship=${s.id}`}>Write statement</Link>}{settings.modules.interview && <Link className="btn" href={`/interview?scholarship=${s.id}`}>Practise interview</Link>}</div>
    <div className="border-t border-line pt-4"><h2 className="font-semibold">Documents{s.documents.length > 0 && ` (${ticked.length}/${s.documents.length})`}</h2><div className="mt-2"><Checklist s={s} /></div>{settings.modules.vault && s.documents.length > 0 && <Link className="link mt-2 inline-block text-sm" href="/documents">Open my documents</Link>}</div>
  </div></aside></div>;
}
