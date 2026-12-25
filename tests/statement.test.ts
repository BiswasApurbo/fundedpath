import { describe, expect, it } from "vitest";
import { PROFESSORS } from "@/data/professors";
import { SCHOLARSHIPS } from "@/data/scholarships";
import { DEMO_SCHOLARSHIPS } from "@/data/demo";
import { interviewQuestions, paperBriefs } from "@/lib/interview";
import { demoProfile, emptyProfile } from "@/lib/profile";
import { makeScholarship } from "@/lib/scholarship-defaults";
import { checkStatement, outline, SECTIONS, wordTarget } from "@/lib/statement";

const now = new Date("2026-12-25T00:00:00Z");
const all = [...SCHOLARSHIPS, ...DEMO_SCHOLARSHIPS].map(makeScholarship), by = (id: string) => all.find((s) => s.id === id)!;
const p = demoProfile(), kaust = by("kaust-fellowship-ms");
const BAD = /undefined|null|NaN|\[object|\.\./;

describe("statement outline", () => {
  it("reads a word target only when the programme states one", () => {
    expect(wordTarget(kaust)).toMatchObject({ words: 750, kind: "about" });
    expect(wordTarget(by("csc-masters"))).toMatchObject({ words: 800, kind: "at least" });
    expect(wordTarget(by("ista-phd"))).toBeNull(); expect(wordTarget(null)).toBeNull();
  });
  it("splits the target over all sections", () => {
    const o = outline(p, kaust, PROFESSORS, 750, now);
    expect(o.map((x) => x.key)).toEqual(SECTIONS.map((x) => x.key));
    expect(Math.abs(o.reduce((a, x) => a + x.words!, 0) - 750)).toBeLessThanOrEqual(10);
    expect(outline(p, null, [], null, now).every((x) => x.words === null)).toBe(true);
  });
  it("uses only profile and record facts, and none for an empty profile", () => {
    const source = JSON.stringify([p, kaust, PROFESSORS]).toLowerCase();
    for (const f of outline(p, kaust, PROFESSORS, 750, now).filter((x) => ["hook", "background", "research"].includes(x.key)).flatMap((x) => x.facts))
      for (const n of f.match(/\d+(\.\d+)?/g) ?? []) expect(source).toContain(n);
    expect(outline(emptyProfile(), null, [], null, now).flatMap((x) => x.facts)).toEqual([]);
  });
  it("renders cleanly for every record", () => { for (const s of all) for (const x of outline(p, s, PROFESSORS, 500, now)) expect([...x.facts, ...x.questions].join("\n"), s.id).not.toMatch(BAD); });
});
describe("statement checks", () => {
  const base = { hook: "I work on leaf disease.", background: "I studied computing.", research: "I trained a classifier that reached 91% test accuracy.", why: "KAUST has a vision group led by Elhoseiny.", future: "I will build tools for farmers." };
  const texts = (t: object, target: number | null = null, kind?: "at least" | "at most") => checkStatement(t, p, kaust, PROFESSORS, target, kind).notes.map((n) => n.text).join("\n");
  it("accepts supported facts", () => expect(texts(base)).toBe(""));
  it("flags unsupported numbers and awards", () => { const t = texts({ ...base, research: "I won a medal and reached 99% accuracy." }); expect(t).toContain("99"); expect(t).toContain("medal"); });
  it("flags a generic reason", () => expect(texts({ ...base, why: "It is a good place with strong teaching." })).toContain("could be sent anywhere"));
  it("applies limits in the right direction", () => { expect(texts(base, 10)).toContain("over"); expect(texts(base, 10, "at least")).not.toContain("over"); expect(texts(base, 900, "at least")).toContain("under"); expect(texts(base, 900, "at most")).toBe(""); });
  it("says nothing about an empty draft", () => expect(checkStatement({}, p, kaust, [], 750)).toEqual({ words: 0, notes: [] }));
});
describe("interview preparation", () => {
  it("renders cleanly with unique ids for every record", () => { for (const s of all) for (const q of [p, emptyProfile()]) { const qs = interviewQuestions(q, s); expect(new Set(qs.map((x) => x.id)).size).toBe(qs.length); expect(qs.map((x) => [x.q, ...x.points, x.missing ?? ""].join("\n")).join("\n"), s.id).not.toMatch(BAD); } });
  it("adapts to the programme", () => { const ids = (id: string) => interviewQuestions(p, by(id)).map((q) => q.id); expect(ids("ista-phd")).toEqual(expect.arrayContaining(["rotation", "english", "idea"])); expect(ids("si-global-professionals")).toContain("lead"); expect(ids("kaust-fellowship-ms")).not.toContain("rotation"); });
  it("never invents a project", () => { const q = interviewQuestions(emptyProfile(), kaust).find((x) => x.id === "project-none")!; expect(q.points).toEqual([]); expect(q.missing).toBeTruthy(); });
  it("lists papers from the same institution only", () => { const b = paperBriefs(p, by("ista-phd"), PROFESSORS, now); expect(b).toHaveLength(3); expect(b.every((x) => x.professor.country === "Austria")).toBe(true); });
});
