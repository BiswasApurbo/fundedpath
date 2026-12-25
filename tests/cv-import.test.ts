import { describe, expect, it } from "vitest";
import { applyFound, readCv, toDate, toMonth } from "@/lib/cv-import";
import { buildCv, type Template } from "@/lib/cv/model";
import { toPdf } from "@/lib/cv/pdf";
import { pdfText } from "@/lib/pdf-text";
import { demoProfile, emptyProfile, profileSchema, type Profile } from "@/lib/profile";

const now = new Date("2026-12-25T00:00:00Z");
const take = (text: string, p = emptyProfile()) => applyFound(p, readCv(text, p, now).found, emptyProfile());
// Fictional person.
const CV = `CURRICULUM VITAE
Example Person
Email: example.person@example.com | Phone: +880 1700-000000
Rajshahi, Bangladesh
github.com/example-person

CAREER OBJECTIVE
Civil engineer interested in flood
modelling.

WORK EXPERIENCE
Site Engineer, Example Builders Ltd    Mar 2023 – Present
• Checked drainage on 12 sites, 45 hours per week
• Trained two juniors
Intern at Example Water Lab (2022 - 2022)
• Collected river samples

ACADEMIC QUALIFICATIONS
Bachelor of Science in Civil Engineering
Example Technical University
01/2018 - 12/2022
CGPA: 3.71 out of 4.00
Higher Secondary Certificate (HSC)
Example College
GPA: 5.00/5.00

TECHNICAL SKILLS
Software: AutoCAD, HEC-RAS; Python
Languages: C++

PUBLICATIONS
[1] E. Person, "Small River Flood Maps," Example Water Journal, 2024. https://example.com/p1
[2] E. Person, "Rain Gauges at School," in Example Conf., 2023.

IELTS
Overall 7.0 (Listening 7.5, Reading 7.0, Writing 6.5, Speaking 7.0)

PERSONAL DETAILS
Date of Birth: 14 May 1999
Nationality: Bangladeshi

REFERENCES
Dr. Someone Else, someone.else@example.com
`;
describe("CV dates", () => {
  it("reads months and never guesses one", () => { expect(["Jan 2021", "September 2020", "03/2019", "2020-07", "2021"].map(toMonth)).toEqual(["2021-01", "2020-09", "2019-03", "2020-07", ""]); });
  it("refuses an ambiguous day", () => { expect(["14 May 1999", "May 14, 1999", "1999-05-14", "14/05/1999", "05/06/1999"].map(toDate)).toEqual(["1999-05-14", "1999-05-14", "1999-05-14", "1999-05-14", ""]); });
});
describe("CV import", () => {
  const p = take(CV);
  it("reads contact details from the top only", () => expect(p).toMatchObject({ name: "Example Person", email: "example.person@example.com", phone: "+880 1700-000000", location: "Rajshahi, Bangladesh", website: "https://github.com/example-person", citizenship: "Bangladesh", dateOfBirth: "1999-05-14", summary: "Civil engineer interested in flood modelling." }));
  it("uses the university CGPA and not the school GPA", () => expect(p).toMatchObject({ cgpa: 3.71, cgpaScale: 4, highestDegree: "bachelor" }));
  it("reads education, work, publications, skills and IELTS", () => {
    expect(p.education.map((e) => [e.degree, e.institution, e.start, e.end])).toEqual([["Bachelor of Science in Civil Engineering", "Example Technical University", "2018-01", "2022-12"], ["Higher Secondary Certificate (HSC)", "Example College", "", ""]]);
    expect(p.experience).toHaveLength(2); expect(p.experience[0]).toMatchObject({ start: "2023-03", end: "", hoursPerWeek: 45 }); expect(p.experience[1]).toMatchObject({ title: "Intern", organisation: "Example Water Lab", start: "" });
    expect(p.publications.map((x) => [x.title, x.year, x.url])).toEqual([["Small River Flood Maps", "2024", "https://example.com/p1"], ["Rain Gauges at School", "2023", ""]]);
    expect(p.skills).toEqual(["AutoCAD", "HEC-RAS", "Python", "C++"]); expect(p.ielts).toEqual({ listening: 7.5, reading: 7, writing: 6.5, speaking: 7 });
  });
  it("never imports referees and says so", () => { expect(p.referees).toEqual([]); expect(JSON.stringify(p)).not.toContain("someone.else"); expect(readCv(CV, emptyProfile(), now).notes.join()).toContain("Referees are not imported"); });
  it("shows what would be replaced and changes nothing by itself", () => {
    const mine = { ...emptyProfile(), name: "Another Name", cgpa: 3.1 }, before = JSON.stringify(mine), r = readCv(CV, mine, now);
    expect(r.found.find((x) => x.id === "name")!.current).toBe("Another Name"); expect(r.found.find((x) => x.id === "cgpa")!.current).toBe("3.1 out of 4");
    expect(JSON.stringify(mine)).toBe(before); expect(applyFound(mine, [], emptyProfile())).toEqual(mine);
  });
  it("offers nothing twice", () => expect(readCv(CV, p, now).found).toEqual([]));
  it("does not guess a missing CGPA scale or IELTS module", () => { const r = readCv("Education\nBSc in Physics\nCGPA 3.5\nLanguages\nIELTS 7.0", emptyProfile(), now); expect(r.found.map((x) => x.id)).not.toContain("cgpa"); expect(r.notes).toHaveLength(2); });
  it("survives empty and odd text", () => { for (const t of ["", "\n\n", "%%%", "Education", "Skills\n,,,;", "a".repeat(5000)]) expect(profileSchema.safeParse(take(t)).success).toBe(true); });
  it("replaces the demo profile and never mixes it with real data", () => expect(applyFound(demoProfile(), readCv("Example Person\n\nSkills\nR", emptyProfile(), now).found, emptyProfile())).toMatchObject({ isDemo: false, skills: ["R"], projects: [] }));
});
describe("PDF round trip", () => {
  it.each(["ats", "academic", "europass"] as Template[])("reads back our own %s CV", async (t) => {
    const want = demoProfile(), { doc } = toPdf(buildCv(want, t), t);
    const got = take((await pdfText(new Uint8Array(doc.output("arraybuffer")))).text);
    const pick = (p: Profile) => ({ name: p.name, email: p.email, cgpa: p.cgpa, ielts: p.ielts, skills: p.skills, degrees: p.education.map((e) => [e.degree, e.institution, e.start, e.end]), jobs: p.experience.map((e) => [e.title, e.organisation, e.start, e.end]), projects: p.projects.map((x) => [x.title, x.description, x.result, x.tech]), papers: p.publications.map((x) => [x.title, x.year, x.venue]) });
    expect(pick(got)).toEqual(pick(want));
  });
});
