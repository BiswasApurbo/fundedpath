import { describe, expect, it } from "vitest";
import { renderMail } from "@/lib/mail";
import { demoProfile } from "@/lib/profile";
import { GIVEN, NO_WORK, refereeCount, refereeTask } from "@/lib/referees";
import { makeScholarship } from "@/lib/scholarship-defaults";

const now = new Date("2026-12-25T00:00:00Z");
const s = makeScholarship({ id: "x", name: "X Award", country: "Y", programme: "Z", degreeLevel: "MSc", sourceUrl: "https://example.com", deadlineDate: "2027-02-20", refereesNeeded: 2 });
const all = [...GIVEN];
describe("referee status", () => {
  it("asks first, and becomes urgent close to the date", () => { expect(refereeTask(s, "not-asked", NO_WORK, now).level).toBe("todo"); expect(refereeTask(s, "not-asked", { ...NO_WORK, due: "2027-01-02" }, now)).toMatchObject({ level: "urgent", ownDue: true, daysLeft: 8 }); });
  it("suggests a reminder after a quiet week", () => { expect(refereeTask(s, "asked", { ...NO_WORK, askedOn: "2026-12-15" }, now).next).toContain("10 days"); expect(refereeTask(s, "asked", { ...NO_WORK, askedOn: "2026-12-23" }, now).next).toBe("Waiting for an answer."); });
  it("lists what an agreed referee still needs", () => { expect(refereeTask(s, "agreed", { ...NO_WORK, given: ["CV"] }, now)).toMatchObject({ level: "todo", toGive: all.slice(1) }); expect(refereeTask(s, "agreed", { ...NO_WORK, given: all }, now).level).toBe("waiting"); });
  it("flags a passed date unless the letter is in", () => { const w = { ...NO_WORK, due: "2026-12-01" }; expect(refereeTask(s, "agreed", w, now).level).toBe("late"); expect(refereeTask(s, "submitted", w, now).level).toBe("done"); });
  it("works without a known deadline", () => expect(refereeTask({ ...s, deadlineDate: null }, "asked", NO_WORK, now)).toMatchObject({ due: null, daysLeft: null, level: "waiting" }));
  it("counts only current referees", () => { expect(refereeCount(s, { a: "agreed", b: "submitted", gone: "agreed" }, ["a", "b"])).toEqual({ needed: 2, agreed: 2, submitted: 1, short: 0 }); expect(refereeCount({ ...s, refereesNeeded: null }, {}, ["a"]).short).toBeNull(); });
  it("drafts a reminder with the agreed date", () => {
    const p = demoProfile(), r = renderMail("referee-reminder", p, { scholarship: s, referee: p.referees[0], due: "2027-02-10" }, now);
    expect(r.ok && r.draft.body).toContain("10 Feb 2027");
    expect(r.ok && r.draft.to).toBe("advisor@example.com");
  });
});
