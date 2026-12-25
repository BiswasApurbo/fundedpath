import { buildSearch, passes } from "./search";
import type { AppState } from "./state-schema";
import type { FundingVerdict } from "./funding";
import type { Scholarship } from "./types";

type Row = { s: Scholarship; funding: { verdict: FundingVerdict } };
type Saved = AppState["searches"][number];
export const matching = (rows: Row[], filters: Saved["filters"], now: Date) => { const search = buildSearch(rows.map((r) => r.s), filters.q); return rows.filter((r) => passes(r, filters, search, now)).map((r) => r.s.id); };
/** Saved searches with scholarships that were not in the list when the user last looked. */
export const freshMatches = (searches: Saved[], rows: Row[], now: Date) =>
  searches.map((search) => ({ search, ids: matching(rows, search.filters, now).filter((id) => !search.seen.includes(id)) })).filter((x) => x.ids.length > 0);

type Watched = AppState["watched"];
/** Everything shortlisted or tracked is watched. */
export const watchedIds = (st: Pick<AppState, "shortlist" | "apps">) => [...new Set([...st.shortlist, ...Object.keys(st.apps)])];
export interface Change { s: Scholarship; kind: "deadline" | "source"; from: string | null; to: string | null }
export function watchChanges(ids: string[], all: Scholarship[], watched: Watched): Change[] {
  return all.flatMap((s): Change[] => {
    const w = watched[s.id];
    if (!w || !ids.includes(s.id)) return [];
    return [...(w.deadline !== s.deadlineDate ? [{ s, kind: "deadline" as const, from: w.deadline, to: s.deadlineDate }] : []), ...(w.status !== s.verification && s.verification === "change-flagged" ? [{ s, kind: "source" as const, from: w.status, to: s.verification }] : [])];
  });
}
/** Starts watching new entries and forgets removed ones. Returns the same object when nothing changed. */
export function syncWatched(ids: string[], all: Scholarship[], watched: Watched): Watched {
  const byId = new Map(all.map((s) => [s.id, s])), next: Watched = {};
  let changed = false;
  for (const id of ids) {
    const s = byId.get(id);
    if (watched[id]) next[id] = watched[id];
    else if (s) { next[id] = { deadline: s.deadlineDate, status: s.verification }; changed = true; }
  }
  return changed || Object.keys(watched).some((id) => !(id in next)) ? next : watched;
}
export const acknowledge = (s: Scholarship, watched: Watched): Watched => ({ ...watched, [s.id]: { deadline: s.deadlineDate, status: s.verification } });
