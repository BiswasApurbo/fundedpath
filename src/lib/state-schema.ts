import * as z from "zod/mini";
import { emptyProfile, profileSchema } from "./profile";

export const APP_STATUSES = ["researching", "preparing", "submitted", "interview", "offer", "rejected"] as const;
export const OUTREACH_STATUSES = ["not-contacted", "drafted", "emailed", "replied-positive", "replied-negative", "no-reply"] as const;
export const REFEREE_STATUSES = ["not-asked", "asked", "agreed", "submitted"] as const;
export const DOC_KINDS = ["transcript", "certificate", "passport", "photo", "cv", "statement", "proposal", "english", "moi", "reference", "work", "medical", "financial", "form", "other"] as const;
export type DocKind = (typeof DOC_KINDS)[number];

const d = z._default;
const str = () => d(z.string().check(z.maxLength(20000)), "");
const num = () => d(z.nullable(z.number()), null);
const list = <T extends z.core.SomeType>(t: T) => d(z.array(t), []);
const rec = <T extends z.core.SomeType>(t: T) => d(z.record(z.string(), t), {});
const bool = (v: boolean) => d(z.boolean(), v);

const MODULES_ON = { cv: true, professors: true, mail: true, cost: true, admitted: true, vault: true, referees: true, statement: true, interview: true, offers: true, visa: true };
const settingsSchema = z.object({
  modules: d(z.object(Object.fromEntries(Object.keys(MODULES_ON).map((k) => [k, bool(true)])) as Record<keyof typeof MODULES_ON, ReturnType<typeof bool>>), MODULES_ON),
  strictness: d(z.enum(["exact", "adjacent", "all"]), "adjacent"),
  currency: d(z.enum(["original", "USD", "EUR", "GBP", "BDT"]), "original"),
  bangla: bool(false), showDemo: bool(false),
});
const fileInfo = z.object({ name: z.string(), size: z.number(), type: z.string() });
export const filtersSchema = z.object({
  q: str(), domain: d(z.string(), "any"), degree: d(z.string(), "any"), country: d(z.string(), "any"), days: d(z.string(), "any"), sort: d(z.string(), "match"),
  funded: bool(false), moi: bool(false), free: bool(false), spouse: bool(false), closed: bool(false),
});
export type Filters = z.infer<typeof filtersSchema>;
export const emptyFilters = (): Filters => filtersSchema.parse({});

const shape = {
  version: d(z.literal(1), 1),
  profile: d(profileSchema, emptyProfile()),
  settings: d(settingsSchema, settingsSchema.parse({})),
  shortlist: list(z.string()), compare: d(z.array(z.string()).check(z.maxLength(3)), []),
  docs: rec(z.array(z.string())),
  apps: rec(z.object({ status: z.enum(APP_STATUSES), note: str(), referees: rec(z.enum(REFEREE_STATUSES)) })),
  outreach: rec(z.object({ status: z.enum(OUTREACH_STATUSES), emailedOn: str(), followUpDue: str(), scholarshipId: str() })),
  drafts: rec(z.object({ subject: z.string(), body: z.string() })),
  costs: rec(z.object({ living: num(), insurance: num(), tuition: num(), visa: num(), travel: num(), currency: str() })),
  vault: list(z.object({ id: z.string(), kind: z.enum(DOC_KINDS), name: z.string(), expiresOn: str(), note: str(), addedOn: str(), forIds: list(z.string()), file: d(z.nullable(fileInfo), null) })),
  refereeWork: rec(z.object({ askedOn: str(), due: str(), given: list(z.string()), remindedOn: str() })),
  statements: rec(z.object({ sections: rec(z.string()), target: num(), versions: list(z.object({ at: z.string(), label: z.string(), sections: z.record(z.string(), z.string()) })) })),
  interviews: rec(z.object({ notes: rec(z.string()), done: list(z.string()) })),
  offers: list(z.object({
    id: z.string(), name: z.string(), scholarshipId: str(), currency: d(z.string(), "USD"), months: num(), stipendMonthly: num(), tuitionYearly: num(), tuitionWaived: num(),
    feesYearly: num(), livingMonthly: num(), insuranceYearly: num(), oneOff: num(), oneOffCovered: num(), spouse: d(z.enum(["unknown", "yes", "partial", "no"]), "unknown"), decideBy: str(), note: str(),
  })),
  visa: rec(z.object({ done: list(z.string()), start: str(), arrival: str() })),
  searches: list(z.object({ id: z.string(), name: z.string(), filters: filtersSchema, seen: z.array(z.string()) })),
  watched: rec(z.object({ deadline: z.nullable(z.string()), status: z.string() })),
  filters: d(z.nullable(filtersSchema), null),
};
export const stateSchema = z.object(shape);
export type AppState = z.infer<typeof stateSchema>;
export type Settings = AppState["settings"];
export type VaultDoc = AppState["vault"][number];
export type Offer = AppState["offers"][number];
export const emptyState = (): AppState => stateSchema.parse({});

/** Referees used to be linked to applications by name. They now have an id, so a corrected name keeps its history. */
export function migrate(s: AppState): AppState {
  if (s.profile.referees.every((r) => r.id)) return s;
  const used = new Set(s.profile.referees.map((r) => r.id).filter(Boolean));
  const byName = new Map<string, string>();
  const referees = s.profile.referees.map((r) => {
    if (r.id) return r;
    const base = `ref-${r.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "x"}`;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    if (r.name && !byName.has(r.name)) byName.set(r.name, id);
    return { ...r, id };
  });
  const apps = Object.fromEntries(Object.entries(s.apps).map(([k, a]) => [k, { ...a, referees: Object.fromEntries(Object.entries(a.referees).map(([n, v]) => [byName.get(n) ?? n, v])) }]));
  return { ...s, profile: { ...s.profile, referees }, apps };
}

/** Reads saved data. A damaged part is reset on its own and named, so one bad value never costs the rest. */
export function readState(raw: string | null): { state: AppState; damaged: string[] } {
  if (raw === null) return { state: emptyState(), damaged: [] };
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return { state: emptyState(), damaged: ["all saved data"] }; }
  if (typeof json !== "object" || json === null || Array.isArray(json)) return { state: emptyState(), damaged: ["all saved data"] };
  const whole = stateSchema.safeParse(json);
  if (whole.success) return { state: migrate(whole.data), damaged: [] };
  const damaged: string[] = [], out: Record<string, unknown> = {};
  for (const [key, schema] of Object.entries(shape) as [string, z.ZodMiniType][]) {
    const value = (json as Record<string, unknown>)[key];
    if (schema.safeParse(value).success) { out[key] = value; continue; }
    damaged.push(key);
    // Keep every healthy entry of a damaged list, record or object.
    if (Array.isArray(value)) out[key] = value.filter((x) => schema.safeParse([x]).success);
    else if (typeof value === "object" && value !== null) out[key] = Object.fromEntries(Object.entries(value).filter(([k, v]) => schema.safeParse({ [k]: v }).success));
    if (!schema.safeParse(out[key]).success) delete out[key];
  }
  return { state: migrate(stateSchema.parse(out)), damaged };
}
export function readImport(raw: string): { state: AppState } | { error: string } {
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return { error: "That file is not valid JSON." }; }
  if (typeof json !== "object" || json === null || !("profile" in json)) return { error: "That file is not a FundedPath export." };
  const r = stateSchema.safeParse(json);
  return r.success ? { state: migrate(r.data) } : { error: `Import stopped: the value at "${r.error.issues[0].path.join(".")}" is not valid. Nothing was changed.` };
}
