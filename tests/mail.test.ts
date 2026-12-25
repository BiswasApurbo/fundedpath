import { describe, expect, it } from "vitest";
import { DEMO_PROFESSORS, DEMO_SCHOLARSHIPS } from "@/data/demo";
import { PROFESSORS } from "@/data/professors";
import { SCHOLARSHIPS } from "@/data/scholarships";
import { flagClaims, MAIL_TEMPLATES, mailWarnings, renderMail, wordCount, type MailKind } from "@/lib/mail";
import { demoProfile, emptyProfile, type Profile } from "@/lib/profile";
import { makeScholarship } from "@/lib/scholarship-defaults";

const now = new Date("2026-12-25T00:00:00Z");
const all = [...SCHOLARSHIPS, ...DEMO_SCHOLARSHIPS].map(makeScholarship);
const profs = [...PROFESSORS, ...DEMO_PROFESSORS];
const sparse: Profile = { ...emptyProfile(), name: "A B", domain: "humanities", degreeTarget: "PhD", education: [{ degree: "BA", institution: "X University", start: "", end: "2024-01", detail: "" }], projects: [{ title: "Map", description: "", result: "", tech: "" }] };
const wordy: Profile = { ...demoProfile(), name: "A Very Long Name With Many Parts", education: [{ degree: "Bachelor of Science in Computer Science and Engineering with Honours", institution: "Example University of Science and Technology", start: "", end: "2024-01", detail: "" }], projects: [{ title: "A long project title about classifying many leaf diseases on phones", description: "word ".repeat(28), result: "reached 91 ".repeat(9), tech: "" }] };
const BAD = /\[[^\]]*\]|\{\{|\}\}|<[^>]+>|undefined|null|NaN|\bTBD\b|XXX|\s\.|,,| {2}/;

describe("mail drafts", () => {
  it("first contact is 180 to 220 words, cites a real paper and has nothing unfilled", () => {
    for (const p of [demoProfile(), sparse, wordy]) for (const professor of profs) for (const scholarship of [null, ...all]) {
      const r = renderMail("first-contact", p, { professor, scholarship }, now);
      if (!r.ok) throw new Error(r.missing.join());
      const n = wordCount(r.draft.body);
      expect(n, `${p.name}/${professor.id}/${scholarship?.id}`).toBeGreaterThanOrEqual(180); expect(n).toBeLessThanOrEqual(220);
      expect(professor.papers.some((x) => r.draft.body.includes(x.title.replace(/[.!?]+$/, "")))).toBe(true);
      expect(`${r.draft.subject}\n${r.draft.body}`).not.toMatch(BAD);
    }
  });
  it("every template renders cleanly and raises no false claims for its own text", () => {
    const p = demoProfile();
    for (const kind of Object.keys(MAIL_TEMPLATES) as MailKind[]) for (const scholarship of all) {
      const c = { professor: PROFESSORS[0], scholarship, referee: p.referees[0], emailedOn: "2026-12-10" };
      const r = renderMail(kind, p, c, now);
      if (!r.ok) { expect(["referee", "referee-reminder"]).toContain(kind); expect(scholarship.deadlineDate).toBeNull(); continue; }
      expect(`${r.draft.subject}\n${r.draft.body}`).not.toMatch(BAD);
      expect(flagClaims(r.draft.body, p, c), `${kind} ${scholarship.id}`).toEqual([]);
    }
  });
  it("refuses to draft and names what is missing", () => {
    const r = renderMail("first-contact", emptyProfile(), { professor: null }, now);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.missing).toEqual(expect.arrayContaining(["your name", "a professor"]));
  });
  it("flags claims that the profile does not support", () => {
    const f = (t: string) => flagClaims(t, demoProfile(), {}).map((x) => x.why).join();
    expect(f("I won a gold medal in 2023.")).toMatch(/won.*|2023/);
    expect(f("I am skilled in Kubernetes.")).toContain("Kubernetes");
    expect(f("My CGPA is 3.95 out of 4.")).toContain("3.95");
    expect(f("My CGPA is 3.52 out of 4.")).toBe("");
    expect(f("I use PyTorch every day.")).toBe("");
  });
  it("warns about a second professor under a one-supervisor rule, and about mass mailing", () => {
    const [a, b] = DEMO_PROFESSORS;
    const o = (status: "emailed" | "replied-negative", emailedOn = "2026-12-20") => ({ status, emailedOn, followUpDue: "", scholarshipId: "" });
    expect(mailWarnings("first-contact", b, profs, all, { [a.id]: o("emailed") }, now)[0]).toContain("one supervisor only");
    expect(mailWarnings("first-contact", b, profs, all, { [a.id]: o("replied-negative") }, now)).toEqual([]);
    expect(mailWarnings("first-contact", b, profs, all, {}, now)).toEqual([]);
    const many = Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`p${i}`, o("emailed")]));
    expect(mailWarnings("first-contact", b, profs, all, many, now).join()).toContain("5 emails");
  });
});
