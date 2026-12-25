"use client";
import Link from "next/link";
import { useState } from "react";
import { deadlineInstant, formatDate } from "@/lib/deadline";
import { GIVEN, NO_WORK, refereeCount, refereeTask, workKey, type RefereeStatus, type RefereeTask, type RefereeWork } from "@/lib/referees";
import { REFEREE_STATUSES, setApp, update, useAppState } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { Check, Chip, Client, Empty, Input, ModuleGate, PageTitle, Select, type Tone } from "./ui";

const LEVEL: Record<RefereeTask["level"], [Tone, string, string]> = { done: ["mint", "Submitted", "✓"], late: ["coral", "Date passed", "×"], urgent: ["coral", "Act now", "!"], waiting: ["sky", "Waiting", "…"], todo: ["amber", "To do", "○"] };
const NAMES: Record<RefereeStatus, string> = { "not-asked": "Not asked", asked: "Asked", agreed: "Agreed", submitted: "Letter submitted" };
export function Referees({ all }: { all: Scholarship[] }) { return <><PageTitle title="Referees">Who has agreed, what they still need from you, and when each letter is due.</PageTitle><Client><ModuleGate module="referees"><Board all={all} /></ModuleGate></Client></>; }

function Board({ all }: { all: Scholarship[] }) {
  const st = useAppState();
  const [now] = useState(() => new Date());
  const people = st.profile.referees.filter((r) => r.name);
  const rows = all.filter((s) => st.apps[s.id] && !["offer", "rejected"].includes(st.apps[s.id].status)).sort((a, b) => (deadlineInstant(a)?.at.getTime() ?? 9e15) - (deadlineInstant(b)?.at.getTime() ?? 9e15));
  if (!people.length) return <Empty title="No referees yet" action={<Link className="btn btn-primary" href="/profile#referees">Add referees</Link>}>Add the people who can write for you to your profile. They then appear here for each application.</Empty>;
  if (!rows.length) return <Empty title="No open applications" action={<Link className="btn btn-primary" href="/scholarships">Find scholarships</Link>}>Track a scholarship to manage its letters.</Empty>;
  return <ul className="space-y-6">{rows.map((s) => { const app = st.apps[s.id], c = refereeCount(s, app.referees, people.map((p) => p.id)); return <li key={s.id} className="panel"><h2 className="text-lg font-semibold"><Link className="hover:text-mint" href={`/scholarships/${s.id}`}>{s.name}</Link></h2>
    <p className="mt-1 text-sm text-muted">{c.needed === null ? "How many referees are needed is not verified." : `${c.agreed} of ${c.needed} agreed, ${c.submitted} submitted.`} {s.refereesWhen}</p>
    {c.short !== null && c.short > 0 && people.length < c.needed! && <p className="mt-2 text-sm text-amber">You need {c.needed! - people.length} more {c.needed! - people.length === 1 ? "referee" : "referees"} in <Link className="underline" href="/profile#referees">your profile</Link>.</p>}
    <ul className="mt-4 grid gap-4 lg:grid-cols-2">{people.map((p) => {
      const key = workKey(s.id, p.id), w = st.refereeWork[key] ?? NO_WORK, status = app.referees[p.id] ?? "not-asked", t = refereeTask(s, status, w, now);
      const set = (patch: Partial<RefereeWork>) => update((x) => ({ ...x, refereeWork: { ...x.refereeWork, [key]: { ...(x.refereeWork[key] ?? NO_WORK), ...patch } } }));
      const today = now.toISOString().slice(0, 10), index = st.profile.referees.findIndex((r) => r.id === p.id);
      return <li key={p.id} className="rounded-lg border border-line p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{p.name}</h3><p className="text-sm text-muted">{[p.position, p.institution].filter(Boolean).join(", ")}</p></div><Chip tone={LEVEL[t.level][0]} icon={LEVEL[t.level][2]}>{LEVEL[t.level][1]}</Chip></div>
        <p className="mt-2 text-sm">{t.next}</p><p className="mt-1 text-sm text-muted">{t.due ? `Due ${formatDate(t.due)}${t.ownDue ? "" : ", the programme deadline"}${t.daysLeft! >= 0 ? `, ${t.daysLeft} ${t.daysLeft === 1 ? "day" : "days"} left` : ""}` : "No date is verified. Set one below."}</p>
        <div className="mt-3"><Select label="Status" value={status} onChange={(v) => { setApp(s.id, { referees: { ...app.referees, [p.id]: v as RefereeStatus } }); if (v === "asked" && !w.askedOn) set({ askedOn: today }); }} options={REFEREE_STATUSES.map((x) => [x, NAMES[x]])} /></div>
        <div className="mt-3 flex flex-wrap gap-2">{status === "not-asked" ? <Link className="btn" href={`/mail?kind=referee&scholarship=${s.id}&referee=${index}`}>Draft the request</Link> : status !== "submitted" && <Link className="btn" href={`/mail?kind=referee-reminder&scholarship=${s.id}&referee=${index}`}>Draft a reminder</Link>}{(status === "asked" || status === "agreed") && <button className="btn" onClick={() => set({ remindedOn: today })}>I reminded them today</button>}</div>
        <details className="mt-3 text-sm"><summary className="py-1">Dates and what they have</summary><div className="mt-2 grid gap-3 sm:grid-cols-2"><Input label="Asked on" type="date" value={w.askedOn} onChange={(askedOn) => set({ askedOn })} /><Input label="Letter due" type="date" value={w.due} hint="Leave empty to use the programme deadline." onChange={(due) => set({ due })} /></div><fieldset className="mt-3"><legend className="label">They already have</legend>{GIVEN.map((g) => <Check key={g} label={g} checked={w.given.includes(g)} onChange={(on) => set({ given: on ? [...w.given, g] : w.given.filter((y) => y !== g) })} />)}</fieldset>{w.remindedOn && <p className="mt-2 text-muted">Last reminder: {formatDate(w.remindedOn)}</p>}</details></li>; })}</ul></li>; })}</ul>;
}
