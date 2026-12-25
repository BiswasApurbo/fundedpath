import { describe, expect, it } from "vitest";
import { countdown, deadlineConflicts, deadlineInstant, isStale, lastSafeStart } from "@/lib/deadline";

const d = (deadlineDate: string | null, deadlineTime: string | null = null, deadlineTimezone: string | null = null) => ({ deadlineDate, deadlineTime, deadlineTimezone });
const now = new Date("2026-12-25T00:00:00Z");

describe("deadlines", () => {
  it("converts zones, including summer time", () => {
    expect(deadlineInstant(d("2027-01-08", "15:00", "Europe/Vienna"))!.at.toISOString()).toBe("2027-01-08T14:00:00.000Z");
    expect(deadlineInstant(d("2026-10-20", "16:00", "Europe/London"))!.at.toISOString()).toBe("2026-10-20T15:00:00.000Z");
  });
  it("marks a missing time as inexact", () => expect(deadlineInstant(d("2027-01-03"))!.exact).toBe(false));
  it("counts down, closes and admits unknowns", () => {
    expect(countdown(d("2027-01-08", "15:00", "Europe/Vienna"), now).days).toBe(14);
    expect(countdown(d("2026-10-20"), now).closed).toBe(true);
    expect(countdown(d("2026-12-25", "12:00", "UTC"), now).label).toBe("Closes within 24 hours");
    expect(countdown(d(null), now)).toMatchObject({ days: null, closed: false, urgency: "unknown" });
  });
  it("computes the last safe start from its parts", () => {
    const base = { ...d("2027-03-31", "23:59", "UTC"), documents: ["a", "b", "c"], refereesNeeded: 2, supervisorRequired: false };
    const r = lastSafeStart(base, now)!;
    expect(r.leadDays).toBe(34);
    expect(r.date.toISOString().slice(0, 10)).toBe("2027-02-25");
    expect(lastSafeStart({ ...base, supervisorRequired: true }, now, true)!.leadDays).toBe(94);
    expect(lastSafeStart({ ...base, deadlineDate: null }, now)).toBeNull();
  });
  it("finds conflicts among open deadlines only", () => {
    const list = [d("2027-02-01"), d("2027-02-05"), d("2027-03-20"), d("2026-10-01"), d(null)];
    expect(deadlineConflicts(list, now).map((c) => c[2])).toEqual([4]);
  });
  it("marks old verification as stale", () => {
    expect(isStale("2026-09-01", now)).toBe(true);
    expect(isStale("2026-12-01", now)).toBe(false);
    expect(isStale(null, now)).toBe(false);
  });
});
