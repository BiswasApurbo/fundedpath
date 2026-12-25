import { DAY, deadlineInstant, formatDate } from "./deadline";
import type { AppState } from "./state-schema";
import type { Scholarship } from "./types";

export const GIVEN = ["CV", "Transcript", "Draft statement", "Programme page and deadline", "How to submit"] as const;
export type RefereeStatus = AppState["apps"][string]["referees"][string];
export type RefereeWork = AppState["refereeWork"][string];
export const NO_WORK: RefereeWork = { askedOn: "", due: "", given: [], remindedOn: "" };
export const workKey = (scholarshipId: string, refereeId: string) => `${scholarshipId}|${refereeId}`;

export interface RefereeTask { status: RefereeStatus; due: Date | null; ownDue: boolean; daysLeft: number | null; toGive: string[]; level: "done" | "late" | "urgent" | "waiting" | "todo"; next: string }
/** What to do next for one referee on one application. */
export function refereeTask(s: Scholarship, status: RefereeStatus, w: RefereeWork, now: Date): RefereeTask {
  const own = w.due ? new Date(`${w.due}T23:59:00Z`) : null;
  const due = own && !Number.isNaN(own.getTime()) ? own : deadlineInstant(s)?.at ?? null;
  const daysLeft = due ? Math.floor((due.getTime() - now.getTime()) / DAY) : null;
  const toGive = GIVEN.filter((g) => !w.given.includes(g));
  const base = { status, due, ownDue: Boolean(w.due), daysLeft, toGive };
  if (status === "submitted") return { ...base, level: "done", next: "Letter submitted. Send a thank-you note." };
  if (daysLeft !== null && daysLeft < 0) return { ...base, level: "late", next: `The date passed on ${formatDate(due!)}. Contact the programme and your referee today.` };
  const near = daysLeft !== null && daysLeft <= 14;
  const since = (d: string) => (d ? Math.floor((now.getTime() - Date.parse(d)) / DAY) : null);
  if (status === "not-asked") return { ...base, level: near ? "urgent" : "todo", next: near ? "Ask today. There is little time left for a letter." : "Ask this person. Two or more weeks of notice is polite." };
  if (status === "asked") {
    const quiet = since(w.askedOn);
    return { ...base, level: near ? "urgent" : "waiting", next: quiet !== null && quiet >= 7 ? `No answer recorded for ${quiet} days. Send one polite reminder.` : near ? "Get a clear yes or no now, and have someone else in mind." : "Waiting for an answer." };
  }
  if (toGive.length) return { ...base, level: near ? "urgent" : "todo", next: `Agreed. Still send: ${toGive.join(", ").toLowerCase().replace(/\bcv\b/, "CV")}.` };
  const reminded = since(w.remindedOn);
  return { ...base, level: near ? "urgent" : "waiting", next: near && (reminded === null || reminded >= 5) ? "Send a short reminder about the date." : "Agreed and informed. Check that the letter arrives." };
}

export function refereeCount(s: Scholarship, referees: Record<string, RefereeStatus>, known: string[]) {
  const states = known.map((id) => referees[id] ?? "not-asked");
  const agreed = states.filter((x) => x === "agreed" || x === "submitted").length, submitted = states.filter((x) => x === "submitted").length;
  return { needed: s.refereesNeeded, agreed, submitted, short: s.refereesNeeded === null ? null : Math.max(0, s.refereesNeeded - agreed) };
}
