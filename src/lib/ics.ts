export interface CalendarEvent { uid: string; date: Date; allDay: boolean; title: string; description?: string; url?: string }
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
/** Lines longer than 75 bytes are folded, never inside a character (RFC 5545). */
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = "", size = 0;
  for (const ch of line) { const n = enc.encode(ch).length; if (size + n > 74) { out += "\r\n "; size = 1; } out += ch; size += n; }
  return out;
}
export function toIcs(events: CalendarEvent[], now: Date): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FundedPath//Deadlines//EN", "CALSCALE:GREGORIAN"];
  for (const e of events) {
    const day = (d: Date) => stamp(d).slice(0, 8);
    lines.push("BEGIN:VEVENT", `UID:${e.uid}@fundedpath`, `DTSTAMP:${stamp(now)}`,
      ...(e.allDay ? [`DTSTART;VALUE=DATE:${day(e.date)}`, `DTEND;VALUE=DATE:${day(new Date(e.date.getTime() + 86_400_000))}`] : [`DTSTART:${stamp(e.date)}`, `DTEND:${stamp(e.date)}`]),
      `SUMMARY:${esc(e.title)}`, ...(e.description ? [`DESCRIPTION:${esc(e.description)}`] : []), ...(e.url ? [`URL:${e.url}`] : []),
      ...(e.title.startsWith("Deadline") ? ["BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-P3D", `DESCRIPTION:${esc(e.title)}`, "END:VALARM"] : []), "END:VEVENT");
  }
  return [...lines, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
