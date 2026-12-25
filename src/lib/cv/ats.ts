import type { Profile } from "../profile";
import { buildCv, cvText, TEMPLATES, type Template } from "./model";

export interface AtsIssue { level: "error" | "warning"; text: string }
/** Characters outside Windows-1252 cannot be drawn by the PDF's built-in fonts. */
export const unsupportedInPdf = (s: string) => [...new Set([...s].filter((c) => c.charCodeAt(0) > 0xff && !"–—‘’“”•…€™".includes(c)))];

export function atsCheck(p: Profile, template: Template, pages: number | null, now: Date): AtsIssue[] {
  const out: AtsIssue[] = [];
  const err = (text: string) => out.push({ level: "error", text }), warn = (text: string) => out.push({ level: "warning", text });
  if (!p.name) err("Your name is missing.");
  if (!p.email) err("Your email is missing.");
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) err(`"${p.email}" does not look like an email address.`);
  if (!p.education.length) err("The Education section is missing.");
  if (!p.skills.length) err("The Skills section is missing.");
  if (!p.experience.length && !p.projects.length) err("Add at least one job or project.");
  if (template === "academic" && !p.publications.length) warn("The academic template puts publications first, but you have none listed.");
  if (!p.phone) warn("No phone number is given.");

  const today = now.toISOString().slice(0, 7);
  for (const [kind, name, start, end] of [...p.education.map((e) => ["Education", e.degree, e.start, e.end]), ...p.experience.map((e) => ["Experience", e.title, e.start, e.end])]) {
    const label = `${kind} "${name || "untitled"}"`;
    if (!name) err(`${kind} has an entry without a title.`);
    if (!start) warn(`${label} has no start date.`);
    if (start && end && end < start) err(`${label} ends before it starts.`);
    if (start && start > today) err(`${label} starts in the future.`);
    if (kind === "Experience" && end && end > today) warn(`${label} has an end date in the future.`);
  }
  for (const x of p.projects) if (!/\d/.test(x.result)) warn(`Project "${x.title || "untitled"}" has no measurable result.`);
  for (const x of p.publications) if (!/^\d{4}$/.test(x.year)) warn(`Publication "${x.title || "untitled"}" needs a four-digit year.`);
  const odd = unsupportedInPdf(cvText(buildCv(p, template)));
  if (odd.length) err(`The PDF cannot show these characters: ${odd.slice(0, 8).join(" ")}. Use Latin letters, or export Word or LaTeX.`);
  const max = TEMPLATES[template].maxPages;
  if (pages !== null && pages > max) err(`The PDF is ${pages} pages. This template should fit on ${max}.`);
  return out;
}
