import { describe, expect, it } from "vitest";
import { DEMO_PROFESSORS } from "@/data/demo";
import { PROFESSORS } from "@/data/professors";
import { matchProfessor, paperTopics, passesStrictness } from "@/lib/professor-match";
import { demoProfile, emptyProfile } from "@/lib/profile";

const now = new Date("2026-12-25T00:00:00Z");
const prof = { ...DEMO_PROFESSORS[0], tags: ["computer-vision", "nlp"] };
describe("professor matching", () => {
  it("names exactly the shared tags", () => {
    const r = matchProfessor(demoProfile(), prof, now);
    expect(r.reasons[0].text).toBe("Shared topics: Computer vision");
    expect(r.relation).toBe("exact");
  });
  it("adds its reasons up to the score and never exceeds 100", () => {
    for (const x of [...PROFESSORS, ...DEMO_PROFESSORS]) for (const p of [demoProfile(), emptyProfile()]) {
      const r = matchProfessor(p, x, now);
      expect(r.score).toBe(r.reasons.reduce((a, b) => a + b.points, 0));
      expect(r.score).toBeLessThanOrEqual(100);
      for (const y of r.reasons) expect(y.points).toBeLessThanOrEqual(y.max);
    }
  });
  it("matches paper words that are really in the title", () => {
    const paper = prof.papers[0];
    const topics = paperTopics(demoProfile(), paper);
    expect(topics).toContain("disease");
    for (const t of topics) expect(paper.title.toLowerCase()).toContain(t);
  });
  it("applies strictness", () => {
    const p = { ...demoProfile(), subfields: ["nlp"] };
    const at = (tags: string[]) => matchProfessor(p, { ...prof, tags }, now);
    expect(passesStrictness(at(["nlp"]), "exact")).toBe(true);
    expect(passesStrictness(at(["computer-vision"]), "exact")).toBe(false);
    expect(passesStrictness(at(["statistics"]), "adjacent")).toBe(true);
    expect(passesStrictness(at(["history"]), "adjacent")).toBe(false);
    expect(passesStrictness(at(["history"]), "all")).toBe(true);
  });
  it("does not reward old papers", () => expect(matchProfessor(demoProfile(), { ...prof, papers: [{ title: "X", year: 2023, url: "" }] }, now).reasons[2].points).toBe(0));
});
