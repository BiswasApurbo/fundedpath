export interface Domain { id: string; label: string; adjacent: string[]; subs: { id: string; label: string }[] }
const sub = (id: string, label: string) => ({ id, label });

export const DOMAINS: Domain[] = [
  { id: "computing", label: "Computing & AI", adjacent: ["mathematics", "electrical"], subs: [
    sub("ai-ml", "AI & machine learning"), sub("computer-vision", "Computer vision"), sub("nlp", "Natural language processing"),
    sub("systems", "Systems & networks"), sub("theory", "Algorithms & theory"), sub("verification", "Formal verification"),
    sub("security", "Security & privacy"), sub("data-science", "Data science"), sub("graphics", "Graphics & HCI")] },
  { id: "mathematics", label: "Mathematics & statistics", adjacent: ["computing", "physical-sciences"], subs: [
    sub("statistics", "Statistics"), sub("optimization", "Optimization"), sub("information-theory", "Information theory"),
    sub("game-theory", "Game theory"), sub("pure-math", "Pure mathematics")] },
  { id: "electrical", label: "Electrical & electronic engineering", adjacent: ["computing", "mechanical"], subs: [
    sub("signal-processing", "Signal processing"), sub("robotics", "Robotics & control"), sub("power", "Power & energy systems"), sub("telecom", "Telecommunications")] },
  { id: "civil", label: "Civil & environmental engineering", adjacent: ["mechanical", "agriculture"], subs: [
    sub("structures", "Structures"), sub("water", "Water resources"), sub("transport", "Transport"), sub("environmental", "Environmental engineering")] },
  { id: "mechanical", label: "Mechanical & materials engineering", adjacent: ["civil", "electrical", "physical-sciences"], subs: [
    sub("materials", "Materials"), sub("thermal", "Thermal & fluids"), sub("manufacturing", "Manufacturing")] },
  { id: "physical-sciences", label: "Physics & chemistry", adjacent: ["mathematics", "mechanical", "life-sciences"], subs: [
    sub("physics", "Physics"), sub("chemistry", "Chemistry"), sub("earth-science", "Earth science")] },
  { id: "life-sciences", label: "Life sciences & health", adjacent: ["physical-sciences", "agriculture"], subs: [
    sub("biology", "Biology"), sub("public-health", "Public health"), sub("neuroscience", "Neuroscience"), sub("bioinformatics", "Bioinformatics")] },
  { id: "agriculture", label: "Agriculture & food", adjacent: ["life-sciences", "civil"], subs: [
    sub("agronomy", "Agronomy"), sub("food-science", "Food science"), sub("aquaculture", "Aquaculture & marine")] },
  { id: "business", label: "Business & economics", adjacent: ["social-sciences", "mathematics"], subs: [
    sub("economics", "Economics"), sub("management", "Management"), sub("finance", "Finance"), sub("entrepreneurship", "Entrepreneurship")] },
  { id: "social-sciences", label: "Social sciences & policy", adjacent: ["business", "humanities"], subs: [
    sub("development", "Development studies"), sub("governance", "Governance & policy"), sub("education", "Education"), sub("law", "Law")] },
  { id: "humanities", label: "Arts & humanities", adjacent: ["social-sciences"], subs: [
    sub("literature", "Literature & languages"), sub("history", "History"), sub("design", "Art & design")] },
];

const byTag = new Map<string, Domain>();
const labels = new Map<string, string>([["all", "All fields"]]);
for (const d of DOMAINS) {
  byTag.set(d.id, d); labels.set(d.id, d.label);
  for (const s of d.subs) { byTag.set(s.id, d); labels.set(s.id, s.label); }
}
export const domainOf = (tag: string) => byTag.get(tag) ?? null;
export const tagLabel = (tag: string) => labels.get(tag) ?? tag;
export type Relation = "exact" | "domain" | "adjacent" | "none";

/** How close a set of tags is to a profile's domain and sub-fields. */
export function relation(domain: string, subs: string[], tags: string[]): Relation {
  if (tags.some((t) => subs.includes(t))) return "exact";
  if (tags.includes("all") || tags.some((t) => byTag.get(t)?.id === domain)) return "domain";
  const adj = byTag.get(domain)?.adjacent ?? [];
  return tags.some((t) => adj.includes(byTag.get(t)?.id ?? "")) ? "adjacent" : "none";
}
