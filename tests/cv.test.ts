import { describe, expect, it } from "vitest";
import { SCHOLARSHIPS } from "@/data/scholarships";
import { atsCheck } from "@/lib/cv/ats";
import { toDocx } from "@/lib/cv/docx";
import { escapeLatex, toLatex } from "@/lib/cv/latex";
import { buildCv, coverage, cvText, scholarshipKeywords, tailor, type Template } from "@/lib/cv/model";
import { toPdf } from "@/lib/cv/pdf";
import { demoProfile, emptyProfile } from "@/lib/profile";
import { makeScholarship } from "@/lib/scholarship-defaults";

const now = new Date("2026-12-25T00:00:00Z");
const T: Template[] = ["ats", "academic", "europass"];
describe("CV", () => {
  it("tailoring reorders and never adds or drops content", () => {
    const p = demoProfile();
    for (const s of SCHOLARSHIPS.map(makeScholarship)) {
      const t = tailor(p, scholarshipKeywords(s));
      expect([...t.skills].sort()).toEqual([...p.skills].sort());
      expect(t.projects).toHaveLength(p.projects.length);
      expect(cvText(buildCv(t, "ats")).split("").sort().join("")).toBe(cvText(buildCv(p, "ats")).split("").sort().join(""));
    }
    expect(tailor(p, ["postgresql"]).projects[0].title).toBe("Bus arrival tracker");
  });
  it("coverage counts only words really present", () => {
    const c = coverage(buildCv(demoProfile(), "ats"), ["python", "astronomy"]);
    expect(c).toEqual({ found: ["python"], absent: ["astronomy"], percent: 50 });
    expect(coverage(buildCv(demoProfile(), "ats"), []).percent).toBeNull();
  });
  it("puts publications before projects in the academic template", () => {
    const h = buildCv(demoProfile(), "academic").sections.map((s) => s.heading);
    expect(h.indexOf("Publications")).toBeLessThan(h.indexOf("Research projects"));
  });
  it("exports text to PDF, Word and LaTeX within the page limit", async () => {
    for (const t of T) {
      const cv = buildCv(demoProfile(), t);
      const { doc, pages } = toPdf(cv, t);
      expect(pages).toBeLessThanOrEqual(t === "ats" ? 1 : 2);
      expect(doc.output()).toContain("Leaf disease classifier");
      expect((await toDocx(cv, t)).size).toBeGreaterThan(3000);
      expect(toLatex(cv)).toContain("\\end{document}");
    }
  });
  it("escapes LaTeX", () => expect(escapeLatex("50% & C_1 {x} \\ #")).toBe("50\\% \\& C\\_1 \\{x\\} \\textbackslash{} \\#"));
  it("finds ATS problems", () => {
    expect(atsCheck(emptyProfile(), "ats", 1, now).filter((i) => i.level === "error").length).toBeGreaterThanOrEqual(5);
    const p = demoProfile();
    const texts = (q = p, pages = 1) => atsCheck(q, "ats", pages, now).map((i) => i.text).join("\n");
    expect(texts()).toContain('Project "Bus arrival tracker" has no measurable result');
    expect(texts({ ...p, experience: [{ ...p.experience[0], start: "2025-02", end: "2024-01" }] })).toContain("ends before it starts");
    expect(texts({ ...p, name: "ডেমো" })).toContain("cannot show these characters");
    expect(texts(p, 2)).toContain("2 pages");
  });
});
