"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { acknowledge, freshMatches, syncWatched, watchChanges, watchedIds } from "@/lib/alerts";
import { formatDate } from "@/lib/deadline";
import { toQuery } from "@/lib/search";
import { update, useAppState, useHydrated } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { useEvaluated } from "@/lib/use-evaluated";
import { Guard } from "./ui";

export function Alerts({ all }: { all: Scholarship[] }) { return useHydrated() ? <Guard small><List all={all} /></Guard> : null; }
const day = (d: string | null) => (d ? formatDate(d) : "not verified");
export const markSeen = (id: string, ids: string[]) => update((st) => ({ ...st, searches: st.searches.map((x) => (x.id === id ? { ...x, seen: [...new Set([...x.seen, ...ids])] } : x)) }));

function List({ all }: { all: Scholarship[] }) {
  const st = useAppState(), rows = useEvaluated(all);
  const [now] = useState(() => new Date());
  const ids = watchedIds(st);
  useEffect(() => { update((s) => { const watched = syncWatched(watchedIds(s), all, s.watched); return watched === s.watched ? s : { ...s, watched }; }); }, [all, st.shortlist, st.apps]);
  const changes = watchChanges(ids, all, st.watched), fresh = freshMatches(st.searches, rows, now);
  if (!changes.length && !fresh.length) return null;
  const name = (id: string) => all.find((s) => s.id === id)?.name ?? id;
  return <section aria-labelledby="alerts-h" className="panel mb-6 border-amber"><h2 id="alerts-h" className="text-lg font-semibold">New since your last visit</h2><ul className="mt-2 divide-y divide-line text-sm">
    {changes.map(({ s, kind, from, to }) => <li key={s.id + kind} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><Link className="link font-medium" href={`/scholarships/${s.id}`}>{s.name}</Link><span className="block text-muted">{kind === "deadline" ? `Deadline changed from ${day(from)} to ${day(to)}. Confirm it on the official page.` : "The official page changed. Check it before you rely on our record."}</span></span><button className="btn" onClick={() => update((x) => ({ ...x, watched: acknowledge(s, x.watched) }))}>Got it</button></li>)}
    {fresh.map(({ search, ids: found }) => <li key={search.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><Link className="link font-medium" href={`/scholarships?${toQuery(search.filters)}`}>{search.name}</Link><span className="block text-muted">{found.length === 1 ? "1 new match" : `${found.length} new matches`}: {found.slice(0, 3).map(name).join(", ")}{found.length > 3 && ", and more"}</span></span><button className="btn" onClick={() => markSeen(search.id, found)}>Got it</button></li>)}
  </ul></section>;
}
