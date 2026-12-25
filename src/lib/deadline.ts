import type { Scholarship } from "./types";

export const DAY = 86_400_000;
export const STALE_AFTER_DAYS = 90;

// Creating an Intl formatter is slow, so each one is kept.
const zones = new Map<string, Intl.DateTimeFormat>();
function zoneFormat(timeZone: string) {
  let f = zones.get(timeZone);
  if (!f) zones.set(timeZone, f = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }));
  return f;
}
/** Offset of an IANA zone at a given instant, in milliseconds. */
function zoneOffset(at: number, timeZone: string): number {
  const parts = zoneFormat(timeZone).formatToParts(new Date(at));
  const g = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - at;
}
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const wall = Date.parse(`${date}T${time.length === 5 ? `${time}:00` : time}Z`);
  const first = wall - zoneOffset(wall, timeZone);
  return new Date(wall - zoneOffset(first, timeZone));
}

// Time zone arithmetic is slow and a deadline is read many times per screen, so each one is worked out once.
const instants = new Map<string, { at: Date; exact: boolean }>();
type DeadlineFacts = Pick<Scholarship, "deadlineDate" | "deadlineTime" | "deadlineTimezone">;
/** The closing instant. Without a published time, the end of that day in UTC is used and `exact` is false. */
export function deadlineInstant(s: DeadlineFacts): { at: Date; exact: boolean } | null {
  if (!s.deadlineDate) return null;
  const key = `${s.deadlineDate}|${s.deadlineTime}|${s.deadlineTimezone}`;
  let d = instants.get(key);
  if (!d) instants.set(key, d = readInstant(s as DeadlineFacts & { deadlineDate: string }));
  return d;
}
function readInstant(s: DeadlineFacts & { deadlineDate: string }): { at: Date; exact: boolean } {
  if (s.deadlineTime && s.deadlineTimezone) return { at: zonedToUtc(s.deadlineDate, s.deadlineTime, s.deadlineTimezone), exact: true };
  return { at: zonedToUtc(s.deadlineDate, "23:59", "UTC"), exact: false };
}

export interface Countdown { days: number | null; closed: boolean; label: string; urgency: "closed" | "urgent" | "soon" | "ok" | "unknown" }
export function countdown(s: DeadlineFacts, now: Date): Countdown {
  const d = deadlineInstant(s);
  if (!d) return { days: null, closed: false, label: "Deadline not verified", urgency: "unknown" };
  const ms = d.at.getTime() - now.getTime();
  if (ms < 0) return { days: Math.ceil(ms / DAY) || 0, closed: true, label: "Closed", urgency: "closed" };
  const days = Math.floor(ms / DAY);
  const label = days === 0 ? "Closes within 24 hours" : days === 1 ? "1 day left" : `${days} days left`;
  return { days, closed: false, label, urgency: days <= 14 ? "urgent" : days <= 45 ? "soon" : "ok" };
}

export interface SafeStart { date: Date; leadDays: number; parts: { label: string; days: number }[]; passed: boolean }
/** Planning heuristic: the deadline minus preparation time for what this programme needs. */
export function lastSafeStart(
  s: DeadlineFacts & Pick<Scholarship, "documents" | "refereesNeeded" | "supervisorRequired">, now: Date, needsEnglishTest = false,
): SafeStart | null {
  const d = deadlineInstant(s);
  if (!d) return null;
  const parts = [{ label: "Writing and review", days: 14 }];
  if (s.documents.length) parts.push({ label: `${s.documents.length} documents`, days: s.documents.length * 2 });
  if (s.refereesNeeded) parts.push({ label: "Referee letters", days: 14 });
  if (s.supervisorRequired) parts.push({ label: "Supervisor contact", days: 30 });
  if (needsEnglishTest) parts.push({ label: "English test and result", days: 30 });
  const leadDays = parts.reduce((a, p) => a + p.days, 0);
  const date = new Date(d.at.getTime() - leadDays * DAY);
  return { date, leadDays, parts, passed: date < now };
}

export function isStale(lastVerified: string | null, now: Date): boolean {
  return lastVerified !== null && now.getTime() - Date.parse(lastVerified) > STALE_AFTER_DAYS * DAY;
}

/** Pairs of open deadlines that fall within `windowDays` of each other. */
export function deadlineConflicts<T extends DeadlineFacts>(items: T[], now: Date, windowDays = 7): [T, T, number][] {
  const open = items.map((s) => ({ s, at: deadlineInstant(s)?.at.getTime() ?? null }))
    .filter((x): x is { s: T; at: number } => x.at !== null && x.at >= now.getTime()).sort((a, b) => a.at - b.at);
  const out: [T, T, number][] = [];
  for (let i = 0; i < open.length; i++)
    for (let j = i + 1; j < open.length && open[j].at - open[i].at <= windowDays * DAY; j++)
      out.push([open[i].s, open[j].s, Math.round((open[j].at - open[i].at) / DAY)]);
  return out;
}
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const formatDate = (d: Date | string) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? "Invalid date" : day.format(x); };
