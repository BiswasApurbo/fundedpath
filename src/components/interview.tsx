"use client";
import Link from "next/link";
import { useState } from "react";
import { interviewQuestions, paperBriefs } from "@/lib/interview";
import { update, useAppState, type AppState } from "@/lib/store";
import type { Professor, Scholarship } from "@/lib/types";
import { Area, Check, Client, Empty, ModuleGate, PageTitle, Select } from "./ui";

type Work = AppState["interviews"][string];
const EMPTY: Work = { notes: {}, done: [] };
type Props = { all: Scholarship[]; profs: Professor[]; initial: string };
export function Interview(props: Props) { return <><PageTitle title="Interview practice">Common questions shaped by the scholarship you choose. These are not questions the programme has published.</PageTitle><Client><ModuleGate module="interview"><Prep {...props} /></ModuleGate></Client></>; }

function Prep({ all, profs, initial }: Props) {
  const st = useAppState();
  const [now] = useState(() => new Date());
  const list = all.filter((s) => st.settings.showDemo || !s.isDemo);
  const [id, setId] = useState(() => list.find((s) => s.id === initial)?.id ?? list.find((s) => st.apps[s.id]?.status === "interview")?.id ?? list.find((s) => st.apps[s.id])?.id ?? "");
  const s = list.find((x) => x.id === id);
  const picker = <div className="mb-6 max-w-md"><Select label="Scholarship" value={id} onChange={setId} options={[["", "Choose a scholarship"], ...list.map((x): [string, string] => [x.id, x.name])]} /></div>;
  if (!s) return <>{picker}<Empty title="Choose a scholarship to start">Questions and talking points then use its record and your profile.</Empty></>;
  const w = st.interviews[id] ?? EMPTY, qs = interviewQuestions(st.profile, s), briefs = paperBriefs(st.profile, s, profs.filter((p) => st.settings.showDemo || !p.isDemo), now);
  const set = (patch: Partial<Work>) => update((x) => ({ ...x, interviews: { ...x.interviews, [id]: { ...(x.interviews[id] ?? EMPTY), ...patch } } }));
  const done = qs.filter((q) => w.done.includes(q.id)).length;
  return <>{picker}<div className="grid gap-6 lg:grid-cols-[1fr_22rem]"><div className="space-y-6"><p role="status" className="text-sm text-muted">{done} of {qs.length} practised</p>
    {(["You", "Your work", "The programme", "Practical"] as const).map((g) => { const items = qs.filter((q) => q.group === g); return items.length > 0 && <section key={g}><h2 className="mb-3 text-xl font-semibold">{g}</h2><ul className="space-y-3">{items.map((q) => <li key={q.id} className="panel"><h3 className="font-semibold">{q.q}</h3>
      {q.points.length > 0 ? <><p className="mt-2 text-sm font-medium">Facts you can use</p><ul className="list-disc space-y-1 pl-5 text-sm text-muted">{q.points.map((x) => <li key={x}>{x}</li>)}</ul></> : q.missing && <p className="mt-2 text-sm text-amber">{q.missing}</p>}
      <details className="mt-3 text-sm" open={Boolean(w.notes[q.id])}><summary className="py-1">My notes</summary><div className="mt-2"><Area label={`Notes for: ${q.q}`} hideLabel rows={3} value={w.notes[q.id] ?? ""} onChange={(v) => set({ notes: { ...w.notes, [q.id]: v } })} /></div></details><div className="mt-2"><Check label="I practised this aloud" checked={w.done.includes(q.id)} onChange={(on) => set({ done: on ? [...w.done, q.id] : w.done.filter((x) => x !== q.id) })} /></div></li>)}</ul></section>; })}</div>
    <aside><div className="panel lg:sticky lg:top-4"><h2 className="font-semibold">Recent papers on record</h2>{briefs.length ? <><p className="mt-1 text-sm text-muted">Titles only. Read the abstract before you mention a paper.</p><ul className="mt-3 space-y-4 text-sm">{briefs.map((b) => <li key={b.professor.id}><p className="font-medium">{b.professor.name}</p><p className="text-muted">{b.professor.department}</p><ul className="mt-1 space-y-2">{b.papers.map(({ paper, topics }) => <li key={paper.url}><a className="link" href={paper.url} target="_blank" rel="noreferrer">{paper.title}</a> ({paper.year}){topics.length > 0 && <span className="block text-muted">Shares with you: {topics.join(", ")}</span>}</li>)}</ul></li>)}</ul></> : <p className="mt-1 text-sm text-muted">No professor from this institution is in our small list. Look for the group you applied to on the official site.</p>}<Link className="link mt-4 inline-block text-sm" href={`/scholarships/${s.id}`}>Open the scholarship record</Link></div></aside></div></>;
}
