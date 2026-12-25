import { formatDate } from "./deadline";
import { tagLabel } from "./domains";
import { computeFunding } from "./funding";
import { matchProfessor, paperTopics } from "./professor-match";
import { ieltsOverall, type Profile } from "./profile";
import type { Paper, Professor, Scholarship } from "./types";

export interface Question { id: string; group: "You" | "Your work" | "The programme" | "Practical"; q: string; points: string[]; missing?: string }
const clean = (s: string) => s.trim().replace(/[.]+$/, "");

/** Common interview questions shaped by the record. Talking points are facts from the profile, never suggestions about what happened. */
export function interviewQuestions(p: Profile, s: Scholarship): Question[] {
  const name = s.name.replace(/^\[Demo\]\s*/, ""), out: Question[] = [];
  const add = (id: string, group: Question["group"], q: string, points: (string | false | null | undefined)[], missing?: string) => {
    const real = points.filter(Boolean) as string[];
    out.push({ id, group, q, points: real, missing: real.length ? undefined : missing });
  };
  const edu = p.education.find((e) => e.degree), job = p.experience.find((e) => e.title);
  const ranked = [...p.projects].filter((x) => x.title).sort((a, b) => Number(/\d/.test(b.result)) - Number(/\d/.test(a.result)));
  add("intro", "You", "Tell us about yourself in two minutes.", [edu && `${clean(edu.degree)}${edu.institution ? `, ${edu.institution}` : ""}`, job && `${clean(job.title)}${job.organisation ? `, ${job.organisation}` : ""}`, p.summary && clean(p.summary)], "Add your education and a short summary to your profile.");
  add("field", "You", `Why ${p.domain ? tagLabel(p.domain).toLowerCase().replace("ai", "AI") : "this field"}, and why now?`, [p.subfields.length > 0 && `Your topics: ${p.subfields.map(tagLabel).join(", ")}`], "Choose your sub-fields in your profile.");
  for (const [i, x] of ranked.slice(0, 2).entries())
    add(`project-${i}`, "Your work", `Walk us through “${clean(x.title)}”. What was hard, and what did you do yourself?`, [x.description && clean(x.description), x.result && `Result: ${clean(x.result)}`, x.tech && `Tools: ${clean(x.tech)}`]);
  if (!ranked.length) add("project-none", "Your work", "Describe a project you are proud of.", [], "Your profile has no project yet. Add one so you can prepare this answer.");
  const pub = p.publications.find((x) => x.title);
  if (pub) add("publication", "Your work", `What is the main idea of “${clean(pub.title)}”, and what is its biggest weakness?`, [[pub.venue, pub.year].filter(Boolean).join(", "), pub.authors && `Authors: ${pub.authors}. Be ready to say which part was yours.`]);
  else if (s.degreeLevel === "PhD") add("publication", "Your work", "How have you prepared for research if you have not published yet?", ranked.map((x) => clean(x.title)).slice(0, 3), "Add research projects to your profile.");
  if (s.degreeLevel === "PhD" || s.studyMode === "thesis") add("idea", "Your work", "What question would you like to answer in your thesis, and what would you try first?", ranked.length ? [`Nearest work in your profile: ${clean(ranked[0].title)}`] : [], "Read two recent papers from the group first.");
  add("why", "The programme", `Why ${name}, and not another programme?`, [`${s.programme}, ${s.country}`, !s.domainTags.includes("all") && `Fields in the record: ${s.domainTags.map(tagLabel).join(", ")}`, s.researchFunds === "yes" || s.researchFunds === "partial" ? "The record lists research funds" : false]);
  if (/rotation/i.test(s.programme)) add("rotation", "The programme", "Which groups would you choose for your rotations, and why more than one?", [s.programme]);
  if (s.workMinHours || s.workMinYears) add("lead", "The programme", "Give an example of leadership at work and what changed because of it.", p.experience.filter((e) => e.title).slice(0, 2).map((e) => `${clean(e.title)}${e.summary ? `: ${clean(e.summary)}` : ""}`), "Add your jobs to your profile.");
  if (/commonwealth|si-global|daad|vliruos|csc|mext|stipendium/.test(s.id)) add("return", "The programme", "How will you use this degree in your home country?", [p.citizenship && `Citizenship in your profile: ${p.citizenship}`]);
  const overall = ieltsOverall(p.ielts);
  if (/interview/i.test(s.englishNote ?? "")) add("english", "Practical", "The interview itself checks your English. Can you explain your work without notes?", [s.englishNote, overall !== null && `Your IELTS: ${overall.toFixed(1)}`]);
  else if (overall !== null && s.ieltsOverall !== null && overall < s.ieltsOverall) add("english", "Practical", "How will you reach the English requirement in time?", [`Your IELTS ${overall.toFixed(1)}; minimum ${s.ieltsOverall.toFixed(1)}`]);
  const f = computeFunding(s);
  add("money", "Practical", f.verdict === "Fully Funded" ? "What will you do if some costs are not covered?" : "How will you pay for what the scholarship does not cover?", [f.reason, p.budget !== null && `Budget in your profile: ${p.budgetCurrency} ${p.budget.toLocaleString("en-US")} a year`]);
  if (s.deadlineDate) add("timeline", "Practical", "When can you start, and what must you finish first?", [p.finalYear && "You are in your final year", `The application deadline is ${formatDate(s.deadlineDate)}`]);
  add("ask", "Practical", "What would you like to ask us?", [s.verification !== "verified" && s.verificationNote, s.spouseSupport === null && p.needsSpouseSupport && "Support for your family is not verified in the record"], "Prepare two questions that the official page does not answer.");
  return out;
}
export interface PaperBrief { professor: Professor; papers: { paper: Paper; topics: string[] }[]; score: number }
/** Titles on record for matched professors, with the topics they share with the profile. */
export const paperBriefs = (p: Profile, s: Scholarship, profs: Professor[], now: Date): PaperBrief[] =>
  profs.filter((x) => x.university === s.university).map((professor) => ({ professor, score: matchProfessor(p, professor, now).score, papers: professor.papers.map((paper) => ({ paper, topics: paperTopics(p, paper) })) })).filter((x) => x.papers.length).sort((a, b) => b.score - a.score).slice(0, 3);
