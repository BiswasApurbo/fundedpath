import { countdown } from "./deadline";
import { DOMAINS, domainOf, tagLabel } from "./domains";
import type { FundingVerdict } from "./funding";
import { emptyFilters, type Filters } from "./state-schema";
import type { Scholarship } from "./types";

type Test = (s: Scholarship) => boolean;
interface Concept { phrases: string[]; meaning: string; test: Test }

/** True when a record is open to this field: the sub-field itself, its whole domain, or every field. */
const openTo = (tag: string): Test => {
  const isDomain = DOMAINS.some((d) => d.id === tag), parent = domainOf(tag)?.id;
  return (s) => s.domainTags.some((t) => t === "all" || t === tag || t === parent || (isDomain && domainOf(t)?.id === tag));
};
const TOPICS: Record<string, string[]> = {
  "ai-ml": ["ml", "ai", "machine learning", "deep learning", "artificial intelligence", "neural networks"], "computer-vision": ["computer vision", "image processing"], nlp: ["nlp", "language processing"],
  "data-science": ["data science", "data analytics", "big data"], security: ["cyber security", "cybersecurity", "infosec"], systems: ["networking", "distributed systems", "operating systems"], graphics: ["hci", "human computer interaction"],
  computing: ["cs", "cse", "computer science", "computing", "software engineering", "software", "informatics", "it"], mathematics: ["maths", "math", "mathematics"], statistics: ["stats", "statistics"],
  electrical: ["eee", "ece", "electrical", "electronics"], robotics: ["robotics", "automation"], telecom: ["telecom", "wireless"], power: ["renewable energy", "power systems"],
  civil: ["civil", "civil engineering"], environmental: ["environmental", "climate"], water: ["water resources", "hydrology"], mechanical: ["mechanical", "mechanical engineering"], materials: ["materials", "nanotechnology"],
  physics: ["physics"], chemistry: ["chemistry"], "life-sciences": ["life sciences", "health", "biotech", "biotechnology"], biology: ["biology", "genetics"], "public-health": ["public health", "mph", "epidemiology"], neuroscience: ["neuroscience"], bioinformatics: ["bioinformatics", "computational biology"],
  agriculture: ["agriculture", "farming"], "food-science": ["food science", "nutrition"], aquaculture: ["fisheries", "aquaculture", "marine"],
  business: ["business", "mba", "commerce"], economics: ["economics", "econ"], finance: ["finance", "accounting"], management: ["management"],
  "social-sciences": ["social science", "social sciences"], development: ["development studies"], governance: ["public policy", "governance", "politics"], education: ["education", "teaching"], law: ["law", "llm"], humanities: ["humanities", "arts"], design: ["design", "fine arts"],
};
const COUNTRY: Record<string, string[]> = {
  "United Kingdom": ["uk", "england", "britain", "great britain", "scotland"], "Saudi Arabia": ["ksa", "saudi"], "Multiple (Europe)": ["europe", "european"], China: ["chinese"], Japan: ["japanese"], Germany: ["german"], Hungary: ["hungarian"], Sweden: ["swedish"], France: ["french"], Austria: ["austrian"], Belgium: ["belgian"],
};
const EUROPE = new Set(["Austria", "Belgium", "France", "Germany", "Hungary", "Sweden", "United Kingdom", "Multiple (Europe)"]);
const CONCEPTS: Concept[] = [
  ...Object.entries(TOPICS).map(([tag, phrases]): Concept => ({ phrases, meaning: tagLabel(tag), test: openTo(tag) })),
  ...Object.entries(COUNTRY).map(([c, phrases]): Concept => ({ phrases, meaning: c === "Multiple (Europe)" ? "Europe" : c, test: (s) => (c === "Multiple (Europe)" ? EUROPE.has(s.country) : s.country === c) })),
  { phrases: ["masters", "master", "master's", "msc", "ms"], meaning: "Master's", test: (s) => s.degreeLevel === "MSc" },
  { phrases: ["phd", "doctorate", "doctoral"], meaning: "PhD", test: (s) => s.degreeLevel === "PhD" },
  { phrases: ["without ielts", "no ielts", "moi"], meaning: "MOI accepted or no test required", test: (s) => s.noRequirement.includes("english") || s.moiAccepted === "yes" || s.moiAccepted === "conditional" },
  { phrases: ["no application fee", "no fee", "free application"], meaning: "No application fee", test: (s) => s.feeType === "free" },
];
const BY_PHRASE = new Map(CONCEPTS.flatMap((c) => c.phrases.map((p): [string, Concept] => [p, c])));
const PHRASES = [...BY_PHRASE.keys()].sort((a, b) => b.length - a.length);
const STOP = new Set("a an and at for from in of on or the to with scholarship scholarships study studying program programme degree".split(" "));
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").replace(/[^a-z0-9'+]+/g, " ").trim();
// Records never change after loading, so their words are split once.
const texts = new WeakMap<Scholarship, string[]>();
function textOf(s: Scholarship): string[] {
  let t = texts.get(s);
  if (!t) texts.set(s, t = [...new Set(norm(`${s.name} ${s.university ?? ""} ${s.country} ${s.programme}`).split(" "))]);
  return t;
}

/** Edit distance where swapping two neighbours counts once. Stops at 3. */
export function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return Math.min(3, d[a.length][b.length]);
}
export interface Search { test: Test; corrected: [string, string][]; meanings: [string, string][] }
/** Reads a query: known phrases first, then plain words, then the closest known word when nothing matches. */
export function buildSearch(all: Scholarship[], q: string): Search {
  let rest = ` ${norm(q)} `;
  const tests: Test[] = [], corrected: Search["corrected"] = [], meanings: Search["meanings"] = [];
  if (!rest.trim()) return { test: () => true, corrected, meanings };
  const says = (s: Scholarship, w: string) => textOf(s).some((x) => x.startsWith(w));
  const concept = (phrase: string) => { const c = BY_PHRASE.get(phrase)!, words = phrase.split(" "); meanings.push([phrase, c.meaning]); tests.push((s) => c.test(s) || (words.every((w) => w.length > 3) && words.every((w) => says(s, w)))); };
  for (const p of PHRASES) if (rest.includes(` ${p} `)) { rest = rest.replace(` ${p} `, "  "); concept(p); }
  for (const w of rest.split(/\s+/).filter((x) => x && !STOP.has(x))) {
    if (all.some((s) => says(s, w))) { tests.push((s) => says(s, w)); continue; }
    const limit = w.length < 4 ? 0 : w.length < 8 ? 1 : 2;
    const best = !limit ? undefined : [...new Set([...all.flatMap(textOf), ...PHRASES.filter((p) => !p.includes(" "))])].filter((v) => v.length > 3 && Math.abs(v.length - w.length) <= limit && !STOP.has(v))
      .map((v) => ({ v, n: distance(w, v) })).filter((x) => x.n <= limit).sort((a, b) => a.n - b.n)[0];
    // Still typing "machi": accept the start of a known phrase.
    const start = best ? undefined : PHRASES.find((p) => w.length > 2 && p.startsWith(w));
    if (best) { corrected.push([w, best.v]); if (BY_PHRASE.has(best.v)) concept(best.v); else tests.push((s) => says(s, best.v)); }
    else if (start) concept(start);
    else tests.push(() => false);
  }
  return { test: (s) => tests.every((t) => t(s)), corrected, meanings };
}

/** One rule set for the list, the saved searches and their alerts. */
export function passes({ s, funding }: { s: Scholarship; funding: { verdict: FundingVerdict } }, f: Filters, search: Search, now: Date): boolean {
  const c = countdown(s, now);
  return search.test(s) && (f.domain === "any" || openTo(f.domain)(s)) && (f.degree === "any" || s.degreeLevel === f.degree) && (f.country === "any" || s.country === f.country)
    && (!f.funded || funding.verdict === "Fully Funded") && (!f.moi || s.moiAccepted === "yes" || s.moiAccepted === "conditional") && (!f.free || s.feeType === "free")
    && (!f.spouse || s.spouseSupport === "yes" || s.spouseSupport === "partial") && (f.closed || !c.closed) && (f.days === "any" || (c.days !== null && !c.closed && c.days <= Number(f.days)));
}

const FLAGS = ["funded", "moi", "free", "spouse", "closed"] as const;
const DAYS = ["30", "60", "90"], SORTS = ["match", "deadline", "funding"];
/** A link that shows the same list to anyone. It holds filters only, never profile data. */
export function toQuery(f: Filters): string {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  for (const k of ["domain", "degree", "country", "days"] as const) if (f[k] !== "any") p.set(k, f[k]);
  if (f.sort !== "match") p.set("sort", f.sort);
  for (const k of FLAGS) if (f[k]) p.set(k, "1");
  return p.toString() || "domain=any";
}
/** Null when the address holds no filter. Unknown values are ignored. */
export function fromQuery(p: Record<string, string | string[] | undefined>, countries: string[]): Filters | null {
  const get = (k: string) => { const v = p[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  if (!Object.keys(emptyFilters()).some((k) => get(k))) return null;
  const one = (k: string, ok: string[], other: string) => (ok.includes(get(k)) ? get(k) : other);
  return { q: get("q").slice(0, 200), domain: one("domain", DOMAINS.map((d) => d.id), "any"), degree: one("degree", ["MSc", "PhD"], "any"), country: one("country", countries, "any"), days: one("days", DAYS, "any"), sort: one("sort", SORTS, "match"),
    ...(Object.fromEntries(FLAGS.map((k) => [k, get(k) === "1"])) as Record<(typeof FLAGS)[number], boolean>) };
}
const FLAG_NAME = { funded: "fully funded", moi: "MOI accepted", free: "no application fee", spouse: "spouse support", closed: "closed rounds too" };
export function describe(f: Filters): string {
  const parts = [f.q.trim() && `“${f.q.trim()}”`, f.degree !== "any" && (f.degree === "MSc" ? "Master's" : f.degree), f.domain !== "any" && tagLabel(f.domain), f.country !== "any" && f.country, f.days !== "any" && `closing within ${f.days} days`, ...FLAGS.map((k) => f[k] && FLAG_NAME[k])].filter(Boolean);
  return parts.length ? parts.join(", ") : "All scholarships";
}
