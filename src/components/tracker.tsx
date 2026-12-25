"use client";
import Link from "next/link";
import { useState } from "react";
import { countdown, deadlineConflicts, deadlineInstant, formatDate, lastSafeStart } from "@/lib/deadline";
import { checklist, isDone } from "@/lib/documents";
import { evaluate, needsEnglishTest } from "@/lib/eligibility";
import { toIcs, type CalendarEvent } from "@/lib/ics";
import { APP_STATUSES, REFEREE_STATUSES, setApp, useAppState } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { Alerts } from "./alerts";
import { Checklist } from "./documents";
import { Area, Chip, Client, Empty, PageTitle, Select } from "./ui";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1).replace("-", " ");
export function Tracker({ all }: { all: Scholarship[] }) { return <><PageTitle title="Application tracker">Status, documents, referees and dates for the scholarships you are working on.</PageTitle><Alerts all={all} /><Client><Board all={all} /></Client></>; }

function Board({ all }: { all: Scholarship[] }) {
  const st = useAppState();
  const { apps, profile, shortlist } = st;
  const [now] = useState(() => new Date());
  const lastSafe = (s: Scholarship) => lastSafeStart(s, now, needsEnglishTest(evaluate(profile, s, now)));
  const rows = all.filter((s) => apps[s.id]).sort((a, b) => (deadlineInstant(a)?.at.getTime() ?? 9e15) - (deadlineInstant(b)?.at.getTime() ?? 9e15));
  const suggestions = all.filter((s) => shortlist.includes(s.id) && !apps[s.id]);
  const working = rows.filter((s) => ["researching", "preparing"].includes(apps[s.id].status));
  const conflicts = deadlineConflicts(working, now);
  const late = working.filter((s) => { const x = lastSafe(s); return apps[s.id].status === "researching" && x?.passed && !countdown(s, now).closed; });
  const events: CalendarEvent[] = rows.flatMap((s) => {
    const d = deadlineInstant(s), safe = lastSafe(s);
    if (!d) return [];
    return [{ uid: `${s.id}-deadline`, date: d.at, allDay: !d.exact, title: `Deadline: ${s.name}`, description: `${s.deadlineNote ?? ""} Confirm on the official page: ${s.sourceUrl}`.trim(), url: s.sourceUrl },
      ...(safe ? [{ uid: `${s.id}-start`, date: safe.date, allDay: true, title: `Last safe start: ${s.name}`, description: `Estimate: ${safe.leadDays} days of preparation.` }] : [])];
  });
  const exportIcs = () => { const url = URL.createObjectURL(new Blob([toIcs(events, now)], { type: "text/calendar" })); const a = document.createElement("a"); a.href = url; a.download = "fundedpath-deadlines.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  const add = suggestions.length > 0 && <div className="panel mb-6"><h2 className="font-semibold">From your shortlist</h2><div className="mt-2 flex flex-wrap gap-2">{suggestions.map((s) => <button key={s.id} className="btn" onClick={() => setApp(s.id, {})}>Track {s.name}</button>)}</div></div>;
  if (!rows.length) return <>{add}<Empty title="Nothing tracked yet" action={<Link className="btn btn-primary" href="/scholarships">Find scholarships</Link>}>Open a scholarship and press “Track this application”.</Empty></>;
  return <>{add}
    <ul className="mb-6 grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Pipeline">{APP_STATUSES.map((st) => <li key={st} className="panel p-3 text-center sm:p-3"><strong className="block text-2xl">{rows.filter((s) => apps[s.id].status === st).length}</strong><span className="text-xs text-muted">{cap(st)}</span></li>)}</ul>
    {conflicts.map(([a, b, days]) => <p key={a.id + b.id} className="mb-3 rounded-lg bg-amber-dim p-3 text-sm text-amber">{a.name} and {b.name} close {days === 0 ? "at almost the same time" : `${days} ${days === 1 ? "day" : "days"} apart`}. Plan one of them early.</p>)}
    {late.map((s) => <p key={s.id} className="mb-3 rounded-lg bg-coral-dim p-3 text-sm text-coral">{s.name}: the last safe start has passed and you are still researching.</p>)}
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]"><ul className="space-y-4">{rows.map((s) => { const a = apps[s.id], c = countdown(s, now), safe = lastSafe(s), done = checklist(s, st, now).filter(isDone); return <li key={s.id} className="panel">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold"><Link className="hover:text-mint" href={`/scholarships/${s.id}`}>{s.name}</Link></h2><p className="mt-1 text-sm text-muted">{s.deadlineDate ? formatDate(s.deadlineDate) : "Deadline not verified"}{safe && !c.closed && `. Last safe start ${formatDate(safe.date)}`}</p></div><Chip tone={c.urgency === "urgent" ? "coral" : c.urgency === "soon" ? "amber" : c.urgency === "ok" ? "mint" : "plain"}>{c.label}</Chip></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2"><Select label="Status" value={a.status} onChange={(v) => setApp(s.id, { status: v as typeof a.status })} options={APP_STATUSES.map((x) => [x, cap(x)])} />
        <div><p className="label">Documents</p>{s.documents.length ? <><div className="mt-3 h-2 rounded bg-raised" role="progressbar" aria-label={`Documents ready for ${s.name}`} aria-valuemin={0} aria-valuemax={s.documents.length} aria-valuenow={done.length}><div className="h-full rounded bg-mint" style={{ width: `${(done.length / s.documents.length) * 100}%` }} /></div><p className="mt-1 text-xs text-muted">{done.length} of {s.documents.length} ready</p></> : <p className="text-sm text-muted">List not verified</p>}</div></div>
      <details className="mt-3 text-sm"><summary className="py-1">Documents, referees and notes</summary><div className="mt-3 grid gap-5 sm:grid-cols-2"><Checklist s={s} />
        <div className="space-y-3"><p className="text-muted">Referees needed: {s.refereesNeeded ?? "not verified"}</p>{profile.referees.filter((r) => r.name).map((r) => <Select key={r.id} label={r.name} value={a.referees[r.id] ?? "not-asked"} onChange={(v) => setApp(s.id, { referees: { ...a.referees, [r.id]: v as (typeof REFEREE_STATUSES)[number] } })} options={REFEREE_STATUSES.map((x) => [x, cap(x)])} />)}{profile.referees.length > 0 && <Link className="link" href="/referees">Open referee manager</Link>}{!profile.referees.length && <p><Link className="link" href="/profile#referees">Add referees to your profile</Link></p>}</div>
        <div className="sm:col-span-2"><Area label="Notes" value={a.note} onChange={(note) => setApp(s.id, { note })} /></div></div><button className="btn mt-3" onClick={() => { if (confirm(`Stop tracking ${s.name}? Its status and notes will be deleted.`)) setApp(s.id, null); }}>Stop tracking</button></details></li>; })}</ul>
      <div className="space-y-3 lg:sticky lg:top-4 lg:self-start"><Calendar rows={rows} now={now} lastSafe={lastSafe} /><button className="btn w-full" disabled={!events.length} onClick={exportIcs}>Export to calendar (.ics)</button>{rows.some((s) => !s.deadlineDate) && <p className="text-xs text-muted">Scholarships without a verified deadline are not in the calendar.</p>}</div></div></>;
}
function Calendar({ rows, now, lastSafe }: { rows: Scholarship[]; now: Date; lastSafe: (s: Scholarship) => ReturnType<typeof lastSafeStart> }) {
  const first = rows.map((s) => deadlineInstant(s)?.at).find((d) => d && d >= now) ?? now;
  const [m, setM] = useState({ y: first.getUTCFullYear(), m: first.getUTCMonth() });
  const start = new Date(Date.UTC(m.y, m.m, 1)), days = new Date(Date.UTC(m.y, m.m + 1, 0)).getUTCDate();
  const iso = (d: number) => new Date(Date.UTC(m.y, m.m, d)).toISOString().slice(0, 10);
  const marks = new Map<string, { text: string; tone: string }[]>();
  const put = (k: string, v: { text: string; tone: string }) => marks.set(k, [...(marks.get(k) ?? []), v]);
  for (const s of rows) {
    const c = countdown(s, now), safe = lastSafe(s);
    if (s.deadlineDate) put(s.deadlineDate, { text: `Deadline: ${s.name}`, tone: { closed: "bg-line text-text", urgent: "bg-coral text-ink", soon: "bg-amber text-ink", ok: "bg-mint text-ink", unknown: "bg-line" }[c.urgency] });
    if (safe) put(safe.date.toISOString().slice(0, 10), { text: `Last safe start: ${s.name}`, tone: "bg-sky text-ink" });
  }
  const month = Array.from({ length: days }, (_, i) => i + 1).filter((d) => marks.has(iso(d)));
  const move = (n: number) => { const d = new Date(Date.UTC(m.y, m.m + n, 1)); setM({ y: d.getUTCFullYear(), m: d.getUTCMonth() }); };
  return <section className="panel" aria-label="Deadline calendar"><div className="flex items-center justify-between"><button className="btn" aria-label="Previous month" onClick={() => move(-1)}>←</button><h2 aria-live="polite" className="font-semibold">{start.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</h2><button className="btn" aria-label="Next month" onClick={() => move(1)}>→</button></div>
    <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs" aria-hidden>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <span key={d} className="py-1 text-muted">{d}</span>)}{Array.from({ length: start.getUTCDay() }, (_, i) => <span key={`b${i}`} />)}{Array.from({ length: days }, (_, i) => { const x = marks.get(iso(i + 1)); return <span key={i} title={x?.map((y) => y.text).join("\n")} className={`grid aspect-square place-items-center rounded ${x ? `${x[0].tone} font-bold` : iso(i + 1) === now.toISOString().slice(0, 10) ? "border border-mint" : "bg-raised/50"}`}>{i + 1}{x && <span className="text-[0.6rem] leading-none">{x[0].text.startsWith("Deadline") ? "due" : "start"}</span>}</span>; })}</div>
    <ul className="mt-3 space-y-1 text-sm">{month.length ? month.flatMap((d) => marks.get(iso(d))!.map((x) => <li key={d + x.text} className="flex gap-2"><span className={`chip shrink-0 ${x.tone}`}>{d}</span>{x.text}</li>)) : <li className="text-muted">Nothing this month.</li>}</ul></section>;
}
