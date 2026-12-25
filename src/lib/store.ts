"use client";
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { emptyProfile, profileSchema } from "./profile";

export const APP_STATUSES = ["researching", "preparing", "submitted", "interview", "offer", "rejected"] as const;
export const OUTREACH_STATUSES = ["not-contacted", "drafted", "emailed", "replied-positive", "replied-negative", "no-reply"] as const;
export const REFEREE_STATUSES = ["not-asked", "asked", "agreed", "submitted"] as const;

const settingsSchema = z.object({
  modules: z.object({ cv: z.boolean().default(true), professors: z.boolean().default(true), mail: z.boolean().default(true), cost: z.boolean().default(true), admitted: z.boolean().default(true) })
    .default({ cv: true, professors: true, mail: true, cost: true, admitted: true }),
  strictness: z.enum(["exact", "adjacent", "all"]).default("adjacent"),
  currency: z.enum(["original", "USD", "EUR", "GBP", "BDT"]).default("original"),
  bangla: z.boolean().default(false), showDemo: z.boolean().default(false),
});
export const stateSchema = z.object({
  version: z.literal(1).default(1),
  profile: profileSchema.default(emptyProfile),
  settings: settingsSchema.default(() => settingsSchema.parse({})),
  shortlist: z.array(z.string()).default([]), compare: z.array(z.string()).max(3).default([]),
  docs: z.record(z.string(), z.array(z.string())).default({}),
  apps: z.record(z.string(), z.object({
    status: z.enum(APP_STATUSES), note: z.string().default(""), referees: z.record(z.string(), z.enum(REFEREE_STATUSES)).default({}),
  })).default({}),
  outreach: z.record(z.string(), z.object({
    status: z.enum(OUTREACH_STATUSES), emailedOn: z.string().default(""), followUpDue: z.string().default(""), scholarshipId: z.string().default(""),
  })).default({}),
  drafts: z.record(z.string(), z.object({ subject: z.string(), body: z.string() })).default({}),
  costs: z.record(z.string(), z.object({ living: z.number().nullable(), insurance: z.number().nullable() })).default({}),
});
export type AppState = z.infer<typeof stateSchema>;
export type Settings = AppState["settings"];

const KEY = "fundedpath:v1";
const SERVER_STATE: AppState = stateSchema.parse({});
let state: AppState | null = null;
let saveFailed = false;
const listeners = new Set<() => void>();

function load(): AppState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? stateSchema.safeParse(JSON.parse(raw)) : null;
    // Unreadable data is kept aside rather than overwritten.
    if (parsed && !parsed.success) localStorage.setItem(`${KEY}:unreadable`, raw!);
    state = parsed?.success ? parsed.data : stateSchema.parse({});
  } catch { state = stateSchema.parse({}); }
  return state;
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { state = null; fn(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
}
export function update(fn: (s: AppState) => AppState) {
  state = fn(load());
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
  listeners.forEach((l) => l());
}
export const useAppState = () => useSyncExternalStore(subscribe, load, () => SERVER_STATE);
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed, () => false);
const noop = () => () => {};
/** False during server rendering and hydration, so browser-only data never causes a mismatch. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

export const setProfile = (patch: Partial<AppState["profile"]>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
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
export const setOutreach = (id: string, patch: Partial<AppState["outreach"][string]>) => update((s) => ({
  ...s, outreach: { ...s.outreach, [id]: { ...(s.outreach[id] ?? { status: "not-contacted", emailedOn: "", followUpDue: "", scholarshipId: "" }), ...patch } },
}));
export function exportState() { return JSON.stringify(load(), null, 2); }
export function importState(raw: string): string | null {
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return "That file is not valid JSON."; }
  if (typeof json !== "object" || json === null || !("profile" in json)) return "That file is not a FundedPath export.";
  const r = stateSchema.safeParse(json);
  if (!r.success) return `Import failed at "${r.error.issues[0].path.join(".")}": ${r.error.issues[0].message}`;
  update(() => r.data);
  return null;
}
export const clearState = () => update(() => stateSchema.parse({}));
