import { describe, expect, it } from "vitest";
import { toIcs } from "@/lib/ics";
const now = new Date("2026-12-25T00:00:00Z");
describe("calendar export", () => {
  const ics = toIcs([
    { uid: "a", date: new Date("2027-01-08T14:00:00Z"), allDay: false, title: "Deadline: A, B; C", description: "বাংলা ".repeat(30) },
    { uid: "b", date: new Date("2027-12-31T23:59:00Z"), allDay: true, title: "Last safe start" }], now);
  it("writes UTC times, all-day ranges and escapes", () => {
    expect(ics).toContain("DTSTART:20270108T140000Z");
    expect(ics).toContain("DTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101");
    expect(ics).toContain("SUMMARY:Deadline: A\\, B\\; C");
  });
  it("folds long lines at 75 bytes", () => { for (const l of ics.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75); });
});
