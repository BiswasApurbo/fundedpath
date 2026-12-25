import { compareCgpa } from "./cgpa";
import { countdown, deadlineInstant, formatDate } from "./deadline";
import { domainOf, relation, tagLabel } from "./domains";
import { computeFunding, estimateCost, formatMoney } from "./funding";
import { ieltsOverall, workTotals, type Profile } from "./profile";
import type { NoRequirementRule, Scholarship } from "./types";

export type RuleId = "deadline" | "citizenship" | "level" | "degree" | "background" | "cgpa" | "english" | "age" | "work" | "spouse" | "budget";
/** pass: met. fail: blocks you. missing: you can still fix or supply it. unknown: the source does not tell us. */
export type RuleStatus = "pass" | "fail" | "missing" | "unknown";
export interface RuleResult { rule: RuleId; label: string; status: RuleStatus; reason: string }
export type Verdict = "Eligible" | "Eligible-if" | "Not eligible";
export interface Eligibility { verdict: Verdict; summary: string; rules: RuleResult[]; blocking: RuleResult[]; missing: RuleResult[]; unknown: RuleResult[] }
/** Converts an amount between currencies, or returns null when no rate is available. */
export type Convert = (amount: number, from: string, to: string) => number | null;
export const sameCurrencyOnly: Convert = (a, f, t) => (f === t ? a : null);

const LABELS: Record<RuleId, string> = {
  deadline: "Deadline", citizenship: "Citizenship", level: "Degree target", degree: "Previous degree", background: "Background",
  cgpa: "CGPA", english: "English proof", age: "Age", work: "Work experience", spouse: "Spouse / dependents", budget: "Budget",
};
const names = (r: RuleResult[]) => r.map((x) => (x.rule === "cgpa" ? "CGPA" : x.rule === "english" ? "English proof" : x.label.toLowerCase())).join(", ");
const MODULES = ["listening", "reading", "writing", "speaking"] as const;
type Out = [RuleStatus, string];

export function ieltsRequirement(s: Scholarship) {
  const modules = { listening: s.ieltsListening, reading: s.ieltsReading, writing: s.ieltsWriting, speaking: s.ieltsSpeaking };
  const known = s.ieltsOverall !== null || MODULES.some((m) => modules[m] !== null);
  const values = MODULES.map((m) => modules[m]);
  const same = values.every((v) => v !== null && v === values[0]);
  const each = same ? `no module below ${values[0]!.toFixed(1)}`
    : MODULES.filter((m) => modules[m] !== null).map((m) => `${m} ${modules[m]!.toFixed(1)}`).join(", ");
  const text = [s.ieltsOverall !== null && `IELTS ${s.ieltsOverall.toFixed(1)} overall`, each].filter(Boolean).join(", ");
  return { modules, known, text };
}

export function ageOn(dob: string, date: Date): number | null {
  const b = new Date(`${dob}T00:00:00Z`);
  if (Number.isNaN(b.getTime()) || b > date) return null;
  let age = date.getUTCFullYear() - b.getUTCFullYear();
  if (date.getUTCMonth() < b.getUTCMonth() || (date.getUTCMonth() === b.getUTCMonth() && date.getUTCDate() < b.getUTCDate())) age--;
  return age;
}

function english(p: Profile, s: Scholarship): Out {
  if (s.noRequirement.includes("english")) return ["pass", s.englishNote ?? "No English test is required."];
  const req = ieltsRequirement(s);
  const overall = ieltsOverall(p.ielts);
  const later = s.scoreAfterDeadline === "yes";
  const problems: string[] = [];
  if (req.known && overall !== null) {
    if (s.ieltsOverall !== null && overall < s.ieltsOverall) problems.push(`overall ${overall.toFixed(1)} is below ${s.ieltsOverall.toFixed(1)}`);
    for (const m of MODULES) {
      const min = req.modules[m];
      if (min !== null && p.ielts[m]! < min) problems.push(`${m} ${p.ielts[m]!.toFixed(1)} is below ${min.toFixed(1)}`);
    }
    if (!problems.length) {
      const partial = s.ieltsOverall === null || MODULES.some((m) => req.modules[m] === null);
      return partial ? ["unknown", `You meet the known part (${req.text}); the full requirement is not verified.`] : ["pass", `Your IELTS ${overall.toFixed(1)} meets ${req.text}.`];
    }
  }
  if (p.moiAvailable && s.moiAccepted === "yes") return ["pass", "An MOI certificate is accepted instead of IELTS, and you have one."];
  if (p.moiAvailable && s.moiAccepted === "conditional") return ["missing", `Confirm that your MOI certificate will be accepted. ${s.moiNote ?? ""}`.trim()];
  if (!req.known) {
    if (s.moiAccepted === "yes" || s.moiAccepted === "conditional") return ["missing", "Get an MOI certificate or an English score. The minimum score is not verified."];
    return ["unknown", s.englishNote ?? "The English requirement is not verified."];
  }
  const moiHint = s.moiAccepted === "yes" ? " An MOI certificate would also be accepted." : s.moiAccepted === "conditional" ? " An MOI certificate may be accepted." : "";
  if (overall === null) {
    const when = later ? " You may apply first and send the score after the deadline." : "";
    return ["missing", `Take IELTS: you need ${req.text}.${when}${moiHint}`];
  }
  const why = `IELTS ${problems.join("; ")}`;
  if (later) return ["missing", `Retake needed: ${why}. The new score may be sent after the deadline.${moiHint}`];
  if (moiHint) return ["missing", `${why}.${moiHint}`];
  if (s.moiAccepted === null) return ["fail", `${why}. Whether MOI is accepted is not verified.`];
  return ["fail", `${why}.`];
}

export function evaluate(p: Profile, s: Scholarship, now: Date, convert: Convert = sameCurrencyOnly, own?: { living?: number | null; insurance?: number | null }): Eligibility {
  const rules: RuleResult[] = [];
  const add = (rule: RuleId, [status, reason]: Out) => rules.push({ rule, label: LABELS[rule], status, reason });
  const none = (r: NoRequirementRule) => s.noRequirement.includes(r);

  const c = countdown(s, now);
  add("deadline", c.days === null ? ["unknown", s.deadlineNote ?? "The deadline is not verified."]
    : c.closed ? ["fail", `This round closed on ${formatDate(s.deadlineDate!)}.`] : ["pass", `${c.label} (${formatDate(s.deadlineDate!)}).`]);

  add("citizenship", !p.citizenship ? ["missing", "Add your citizenship to your profile."]
    : s.excludedCitizenships.includes(p.citizenship) ? ["fail", `Citizens of ${p.citizenship} cannot apply.`]
    : s.citizenships === null ? ["unknown", "The list of eligible citizenships is not verified."]
    : s.citizenships.includes("all") ? ["pass", "Open to your citizenship."]
    : s.citizenships.includes(p.citizenship) ? ["pass", `${p.citizenship} is on the eligible list.`] : ["fail", `${p.citizenship} is not on the list of eligible citizenships.`]);

  add("level", !p.degreeTarget ? ["missing", "Choose MSc or PhD as your target."]
    : p.degreeTarget === s.degreeLevel ? ["pass", `Matches your ${s.degreeLevel} target.`] : ["fail", `This funds a ${s.degreeLevel}; your target is ${p.degreeTarget}.`]);

  const rank = { "": -1, none: 0, bachelor: 1, master: 2 }[p.highestDegree];
  if (s.requiredDegree === null) add("degree", ["unknown", "The required previous degree is not verified."]);
  else {
    const need = s.requiredDegree === "master" ? 2 : 1, name = need === 2 ? "Master's" : "Bachelor's";
    add("degree", rank === -1 ? ["missing", "Add your highest completed degree."] : rank >= need ? ["pass", `You hold the required ${name} degree.`]
      : p.finalYear && rank === need - 1 ? ["missing", `Finish your ${name} degree before the programme starts.`] : ["fail", `A completed ${name} degree is required.`]);
  }

  if (none("background")) add("background", ["pass", "No specific background is required."]);
  else if (s.requiredBackground === null) add("background", ["unknown", s.backgroundNote ?? "The required background is not verified."]);
  else if (!p.domain) add("background", ["missing", "Choose your domain."]);
  else if (s.requiredBackground.includes("all") || s.requiredBackground.some((t) => domainOf(t)?.id === p.domain)) add("background", ["pass", s.backgroundNote ? `Your field is included. ${s.backgroundNote}` : "Your field is included."]);
  else add("background", ["fail", `${tagLabel(p.domain)} is not among the accepted backgrounds.`]);

  if (none("cgpa")) add("cgpa", ["pass", s.cgpaNote ?? "No fixed CGPA minimum."]);
  else if (s.cgpaMin === null || s.cgpaScale === null) add("cgpa", ["unknown", s.cgpaNote ?? "The CGPA minimum is not verified."]);
  else if (p.cgpa === null) add("cgpa", ["missing", `Add your CGPA. The minimum is ${s.cgpaMin} on a ${s.cgpaScale} scale.`]);
  else if (p.cgpa < 0 || p.cgpa > p.cgpaScale) add("cgpa", ["missing", `Your CGPA ${p.cgpa} does not fit a ${p.cgpaScale} scale. Correct your profile.`]);
  else {
    const r = compareCgpa(p.cgpa, p.cgpaScale, s.cgpaMin, s.cgpaScale);
    const mine = r.approximate ? `${p.cgpa}/${p.cgpaScale}, about ${r.converted}/${s.cgpaScale},` : `${p.cgpa}/${p.cgpaScale}`;
    add("cgpa", r.result === "borderline" ? ["unknown", `Your CGPA ${mine} is too close to the ${s.cgpaMin} minimum to be sure after conversion. Ask the admission office.`]
      : r.result === "pass" ? ["pass", `Your CGPA ${mine} meets the ${s.cgpaMin} minimum.`] : ["fail", `Your CGPA ${mine} is below the ${s.cgpaMin} minimum.`]);
  }

  add("english", english(p, s));

  if (none("age")) add("age", ["pass", s.ageNote ?? "No upper age limit is listed."]);
  else if (s.ageMax === null) add("age", ["unknown", s.ageNote ?? "Whether there is an age limit is not verified."]);
  else {
    const ref = s.ageRefDate ? new Date(`${s.ageRefDate}T00:00:00Z`) : deadlineInstant(s)?.at ?? now;
    const age = p.dateOfBirth ? ageOn(p.dateOfBirth, ref) : null;
    const on = `on ${formatDate(ref)}${s.ageRefDate ? "" : " (reference date not verified)"}`;
    add("age", age === null ? ["missing", `Add your date of birth. The limit is ${s.ageMax}.`]
      : age <= s.ageMax ? (s.ageRefDate || age < s.ageMax ? ["pass", `You are ${age} ${on}; the limit is ${s.ageMax}.`] : ["unknown", `You are ${age} ${on}, exactly at the limit. Check the reference date.`])
      : ["fail", `You are ${age} ${on}; the limit is ${s.ageMax}.`]);
  }

  if (none("work")) add("work", ["pass", s.workNote ?? "No work experience is required."]);
  else if (s.workMinHours === null && s.workMinYears === null) add("work", ["unknown", s.workNote ?? "Whether work experience is required is not verified."]);
  else {
    const w = workTotals(p, now);
    const need = s.workMinHours !== null ? `${s.workMinHours.toLocaleString("en-US")} hours` : `${s.workMinYears} years`;
    const have = s.workMinHours !== null ? `${w.hours.toLocaleString("en-US")} hours` : `${w.years} years`;
    const ok = s.workMinHours !== null ? w.hours >= s.workMinHours : w.years >= s.workMinYears!;
    const extra = s.workNote ? ` ${s.workNote}` : "";
    add("work", ok ? ["pass", `Your profile shows about ${have}; ${need} are needed.${extra}`]
      : p.experience.length === 0 || w.incomplete ? ["missing", `${need} are needed; your profile shows ${have}. Add dates and weekly hours for every job.${extra}`]
      : ["fail", `${need} are needed; your profile shows about ${have}.${extra}`]);
  }

  if (p.needsSpouseSupport) add("spouse", s.spouseSupport === null ? ["unknown", "Spouse and dependent support is not verified."]
    : s.spouseSupport === "yes" ? ["pass", "Spouse or dependent support is included."]
    : ["missing", s.spouseSupport === "partial" ? `Support is only partial: ${s.spouseNote ?? "see the source"}. Plan the rest yourself.` : "No spouse support. You would need your own funds for them."]);

  const funding = computeFunding(s);
  if (funding.verdict === "Fully Funded") add("budget", ["pass", "Tuition and a stipend are covered."]);
  else {
    const e = estimateCost(s, own);
    if (e.net === null || !e.currency) add("budget", ["unknown", `The yearly cost cannot be estimated: ${e.missing.join(", ")} not verified.`]);
    else if (p.budget === null) add("budget", ["missing", `Add your yearly budget. The estimate is ${formatMoney(e.net, e.currency)} a year.`]);
    else {
      const mine = convert(p.budget, p.budgetCurrency, e.currency);
      add("budget", mine === null ? ["unknown", `The estimate is ${formatMoney(e.net, e.currency)} a year, but no exchange rate is available to compare it with your ${p.budgetCurrency} budget.`]
        : mine >= e.net ? ["pass", `Your budget covers the estimated ${formatMoney(e.net, e.currency)} a year.`]
        : ["missing", `Find about ${formatMoney(e.net - mine, e.currency)} more a year. The estimated cost is ${formatMoney(e.net, e.currency)}.`]);
    }
  }

  const pick = (st: RuleStatus) => rules.filter((r) => r.status === st);
  const blocking = pick("fail"), missing = pick("missing"), unknown = pick("unknown");
  if (blocking.length) return { verdict: "Not eligible", summary: blocking[0].reason, rules, blocking, missing, unknown };
  if (missing.length) return { verdict: "Eligible-if", summary: missing[0].reason, rules, blocking, missing, unknown };
  if (unknown.length) return { verdict: "Eligible-if", summary: `Confirm on the official page: ${names(unknown)}.`, rules, blocking, missing, unknown };
  return { verdict: "Eligible", summary: "You meet every published rule.", rules, blocking, missing, unknown };
}

export interface MatchScore { score: number; reasons: { points: number; max: number; text: string }[] }
/** How well a scholarship fits the profile. It is not a chance of admission. Unverified facts earn no points. */
export function matchScore(p: Profile, s: Scholarship, e: Eligibility): MatchScore {
  const reasons: MatchScore["reasons"] = [];
  const add = (points: number, max: number, text: string) => reasons.push({ points: Math.round(points), max, text });
  const rel = p.domain ? relation(p.domain, p.subfields, s.domainTags) : "none";
  if (s.domainTags.includes("all")) add(25, 35, "Open to all fields");
  else add({ exact: 35, domain: 30, adjacent: 12, none: 0 }[rel], 35, rel === "exact" ? `Shares your sub-field: ${s.domainTags.filter((t) => p.subfields.includes(t)).map(tagLabel).join(", ")}` : rel === "domain" ? "Covers your domain" : rel === "adjacent" ? "Covers a related field" : "Outside your field");
  const f = computeFunding(s).verdict;
  add({ "Fully Funded": 25, "Partially Funded": 12, "Self-Funded": 0, "Not verified": 0 }[f], 25, f === "Not verified" ? "Funding not verified, so no points" : f);
  const met = e.rules.filter((r) => r.status === "pass").length;
  add((met / e.rules.length) * 30, 30, `${met} of ${e.rules.length} eligibility rules confirmed`);
  if (p.targetCountries.length) add(p.targetCountries.includes(s.country) ? 10 : 0, 10, p.targetCountries.includes(s.country) ? `${s.country} is a target country` : `${s.country} is not in your target countries`);
  const max = reasons.reduce((a, r) => a + r.max, 0);
  return { score: Math.round((reasons.reduce((a, r) => a + r.points, 0) / max) * 100), reasons };
}

export type Tier = "Reach" | "Match" | "Safe";
/** Classification by margin over published minimums. */
export function classify(p: Profile, s: Scholarship, e: Eligibility): { tier: Tier; reason: string } {
  if (e.verdict === "Not eligible") return { tier: "Reach", reason: `Blocked now: ${names([e.blocking[0]])}` };
  if (e.missing.length) return { tier: "Reach", reason: `Still missing: ${names(e.missing)}` };
  if (e.unknown.length) return { tier: "Reach", reason: `Cannot be called safer until verified: ${names(e.unknown)}` };
  const thin: string[] = [];
  if (s.cgpaMin !== null && s.cgpaScale && p.cgpa !== null) {
    if (compareCgpa(p.cgpa, p.cgpaScale, s.cgpaMin, s.cgpaScale).converted < s.cgpaMin + s.cgpaScale * 0.1) thin.push("CGPA is less than 10% of the scale above the minimum");
  } else thin.push("no published CGPA minimum to measure against");
  const overall = ieltsOverall(p.ielts);
  if (s.ieltsOverall !== null && !(overall !== null && overall >= s.ieltsOverall + 0.5)) thin.push("English is less than half a band above the minimum");
  return thin.length ? { tier: "Match", reason: `All rules met; ${thin.join("; ")}` } : { tier: "Safe", reason: "All rules met with a clear margin on CGPA and English" };
}

/** True when the plan has to leave time for sitting an English test. */
export const needsEnglishTest = (e: Eligibility) => e.rules.some((r) => r.rule === "english" && r.status === "missing" && /^(Take IELTS|Retake|IELTS)/.test(r.reason));
export const verdictText = (v: Verdict) => (v === "Eligible-if" ? "Eligible if" : v);

const RANK: Record<Verdict, number> = { "Not eligible": 0, "Eligible-if": 1, Eligible: 2 };
export interface Gap { id: string; action: string; unlocks: { id: string; name: string; from: Verdict; to: Verdict }[] }
/** For each realistic improvement, which verdicts would get better, or which rule would be settled with nothing else blocking. */
export function gapAnalysis(p: Profile, list: Scholarship[], now: Date, convert: Convert = sameCurrencyOnly): Gap[] {
  const scenarios: { id: string; action: string; rule: RuleId; profile: Profile }[] = [];
  const now4 = MODULES.map((m) => p.ielts[m] ?? 0);
  for (const [overall, floor] of [[6, 5.5], [6.5, 6], [7, 6.5], [7.5, 7]] as const) {
    // The cheapest score set that satisfies both numbers, never lowering what you already have.
    const next = now4.map((v) => Math.max(v, floor));
    while (ieltsOverall({ listening: next[0], reading: next[1], writing: next[2], speaking: next[3] })! < overall) next[next.indexOf(Math.min(...next))] += 0.5;
    if (next.some((v, i) => v > now4[i]))
      scenarios.push({ id: `ielts-${overall}`, rule: "english", action: `IELTS ${overall.toFixed(1)}, no module below ${floor.toFixed(1)}`, profile: { ...p, ielts: { listening: next[0], reading: next[1], writing: next[2], speaking: next[3] } } });
  }
  if (!p.moiAvailable) scenarios.push({ id: "moi", rule: "english", action: "An MOI certificate from your university", profile: { ...p, moiAvailable: true } });
  if (p.highestDegree === "bachelor") scenarios.push({ id: "master", rule: "degree", action: "A completed Master's degree", profile: { ...p, highestDegree: "master" } });
  const jobs = { title: "", organisation: "", start: `${now.getUTCFullYear() - 2}-01`, end: "", hoursPerWeek: 40, summary: "" };
  scenarios.push({ id: "work", rule: "work", action: "Two years of full-time work experience", profile: { ...p, experience: [jobs, ...p.experience] } });

  const current = list.map((s) => evaluate(p, s, now, convert));
  return scenarios.map(({ id, action, rule, profile }) => ({
    id, action,
    unlocks: list.flatMap((s, i) => {
      const a = current[i], b = evaluate(profile, s, now, convert);
      const st = (e: Eligibility) => e.rules.find((r) => r.rule === rule)!.status;
      const better = RANK[b.verdict] > RANK[a.verdict] || (st(a) !== "pass" && st(b) === "pass" && b.verdict !== "Not eligible");
      return better ? [{ id: s.id, name: s.name, from: a.verdict, to: b.verdict }] : [];
    }),
  })).filter((g) => g.unlocks.length).sort((a, b) => b.unlocks.length - a.unlocks.length);
}
