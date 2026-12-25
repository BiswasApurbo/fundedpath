import type { Step, Timing } from "../data/country-guides";

const addMonths = (d: Date, n: number) => { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)); const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate(); x.setUTCDate(Math.min(d.getUTCDate(), last)); return x; };
/** The calendar date of a rule, from the course start or the arrival date. */
export function timingDate(t: Timing, start: string, arrival: string): Date | null {
  const raw = t.from === "start" ? start : arrival;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const base = new Date(`${raw}T00:00:00Z`);
  return Number.isNaN(base.getTime()) ? null : new Date(addMonths(base, t.months ?? 0).getTime() + (t.days ?? 0) * 86_400_000);
}
export const datedSteps = (steps: Step[], start: string, arrival: string) => steps.flatMap((s) => { const at = s.timing && timingDate(s.timing, start, arrival); return at ? [{ step: s, at, kind: s.timing!.kind }] : []; }).sort((a, b) => a.at.getTime() - b.at.getTime());
