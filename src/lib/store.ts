"use client";
import { useSyncExternalStore } from "react";
import { deleteAllFiles } from "./files";
import { emptyState, readImport, readState, type AppState, type Settings } from "./state-schema";

export * from "./state-schema";

const KEY = "fundedpath:v1", BACKUPS = "fundedpath:backups";
const SERVER_STATE = emptyState();
let state: AppState | null = null;
let saveFailed = false;
let damaged: string[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export interface Backup { at: string; reason: string; raw: string }
export function getBackups(): Backup[] {
  try { const b = JSON.parse(localStorage.getItem(BACKUPS) ?? "[]"); return Array.isArray(b) ? b.filter((x) => typeof x?.raw === "string" && typeof x?.at === "string") : []; } catch { return []; }
}
/** Keeps the last three copies. Returns false when the browser has no room. */
function backup(reason: string, raw: string | null): boolean {
  if (!raw) return true;
  const next = [{ at: new Date().toISOString(), reason, raw }, ...getBackups()];
  for (let n = 3; n >= 1; n--) try { localStorage.setItem(BACKUPS, JSON.stringify(next.slice(0, n))); return true; } catch { /* try with fewer copies */ }
  return false;
}
function load(): AppState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    const r = readState(raw);
    if (r.damaged.length) backup(`Damaged data: ${r.damaged.join(", ")}`, raw);
    damaged = r.damaged;
    state = r.state;
  } catch { state = emptyState(); }
  return state;
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { state = null; fn(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
}
export function update(fn: (s: AppState) => AppState) {
  const next = fn(load());
  if (next === state) return;
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
  emit();
}
export const useAppState = () => useSyncExternalStore(subscribe, load, () => SERVER_STATE);
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed, () => false);
const NONE: string[] = [];
export const useDamaged = () => useSyncExternalStore(subscribe, () => { load(); return damaged; }, () => NONE);
export const dismissDamaged = () => { damaged = NONE; emit(); };
const noop = () => () => {};
/** False during server rendering and hydration, so browser-only data never causes a mismatch. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

export const setProfile = (patch: Partial<AppState["profile"]>) => update((s) => ({
  ...s, profile: { ...s.profile, ...patch },
  // Remembered filters belong to the old field or degree.
  filters: "domain" in patch || "degreeTarget" in patch ? null : s.filters,
}));
export const setSettings = (patch: Partial<Settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
export const toggleShortlist = (id: string) => update((s) => ({ ...s, shortlist: toggle(s.shortlist, id) }));
export const toggleCompare = (id: string) => update((s) => (!s.compare.includes(id) && s.compare.length >= 3 ? s : { ...s, compare: toggle(s.compare, id) }));
export const toggleDoc = (id: string, doc: string) => update((s) => ({ ...s, docs: { ...s.docs, [id]: toggle(s.docs[id] ?? [], doc) } }));
export const setApp = (id: string, patch: Partial<AppState["apps"][string]> | null) => update((s) => {
  const apps = { ...s.apps };
  if (patch === null) delete apps[id];
  else apps[id] = { ...(apps[id] ?? { status: "researching", note: "", referees: {} }), ...patch };
  return { ...s, apps };
});
const NO_COSTS = { living: null, insurance: null, tuition: null, visa: null, travel: null, currency: "" };
export const setCosts = (id: string, patch: Partial<AppState["costs"][string]>) => update((s) => ({ ...s, costs: { ...s.costs, [id]: { ...(s.costs[id] ?? NO_COSTS), ...patch } } }));
export const setOutreach = (id: string, patch: Partial<AppState["outreach"][string]>) => update((s) => ({
  ...s, outreach: { ...s.outreach, [id]: { ...(s.outreach[id] ?? { status: "not-contacted", emailedOn: "", followUpDue: "", scholarshipId: "" }), ...patch } },
}));
export const exportState = () => JSON.stringify(load(), null, 2);
const NO_ROOM = "Your browser has no room for a backup of your current data, so nothing was changed. Export it, then try again.";
/** Replaces everything, after saving a backup. Returns an error message, or null. */
export function importState(raw: string, reason = "Before an import"): string | null {
  const r = readImport(raw);
  if ("error" in r) return r.error;
  if (!backup(reason, localStorage.getItem(KEY))) return NO_ROOM;
  update(() => r.state);
  return null;
}
export function replaceProfile(profile: AppState["profile"], reason: string): string | null {
  if (!backup(reason, localStorage.getItem(KEY))) return NO_ROOM;
  update((s) => ({ ...s, profile }));
  return null;
}
/** Removes data, backups and stored files. */
export async function deleteEverything() {
  localStorage.removeItem(BACKUPS); localStorage.removeItem(`${KEY}:unreadable`);
  update(() => emptyState());
  localStorage.removeItem(KEY);
  await deleteAllFiles();
}
