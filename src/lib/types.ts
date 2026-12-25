import type { Reading } from "./adapters";

export type YesNo = "yes" | "no";
export type Coverage = "yes" | "no" | "partial";
export type Conditional = "yes" | "no" | "conditional";
export type DegreeLevel = "MSc" | "PhD";
/** Rules for which the official requirement list was read and contains no such requirement. */
export type NoRequirementRule = "cgpa" | "age" | "work" | "english" | "background";
export type VerificationStatus = "verified" | "change-flagged" | "stale" | "unverified";

export interface ChangeEntry { at: string; kind: string; summary: string }
export interface AdmittedProfile {
  isDemo: boolean; degree: string; cgpaRange: string; englishScore: string;
  publications: number | null; outcome: string; year: number; sourceUrl: string | null;
}
export interface SourceInfo {
  lastCheckedAt: string | null; lastResult: string | null; lastError: string | null; diffSummary: string | null;
  readings: Reading[];
}

/** null always means "we could not verify this". It is never replaced by a guess. */
export interface Scholarship {
  id: string; isDemo: boolean; name: string; university: string | null; country: string; programme: string;
  degreeLevel: DegreeLevel; studyMode: "thesis" | "coursework" | "either" | null; domainTags: string[];
  sourceUrl: string; extraSourceUrls: string[]; portalUrl: string | null;
  citizenships: string[] | null; excludedCitizenships: string[]; requiredDegree: "bachelor" | "master" | null;
  requiredBackground: string[] | null; backgroundNote: string | null;
  cgpaMin: number | null; cgpaScale: number | null; cgpaNote: string | null;
  ageMax: number | null; ageRefDate: string | null; ageNote: string | null;
  workMinHours: number | null; workMinYears: number | null; workNote: string | null;
  noRequirement: NoRequirementRule[];
  ieltsOverall: number | null; ieltsListening: number | null; ieltsReading: number | null;
  ieltsWriting: number | null; ieltsSpeaking: number | null; toeflAlternative: string | null;
  moiAccepted: Conditional | null; moiNote: string | null; englishDegreeAccepted: Conditional | null;
  scoreAfterDeadline: YesNo | null; englishNote: string | null;
  feeType: "free" | "paid" | "waivable" | null; feeAmount: number | null; feeCurrency: string | null; feeNote: string | null;
  tuitionCoverage: number | null; stipendProvided: boolean | null; stipendAmount: number | null;
  stipendCurrency: string | null; stipendPeriod: "month" | "year" | null; stipendNote: string | null;
  housing: Coverage | null; travel: Coverage | null; insurance: Coverage | null;
  spouseSupport: Coverage | null; spouseNote: string | null; researchFunds: Coverage | null;
  yearlyTuition: number | null; yearlyLiving: number | null; yearlyInsurance: number | null;
  costCurrency: string | null; costNote: string | null;
  deadlineDate: string | null; deadlineTime: string | null; deadlineTimezone: string | null; deadlineNote: string | null;
  supervisorRequired: boolean | null; oneSupervisorOnly: boolean | null;
  documents: string[]; refereesNeeded: number | null; refereesWhen: string | null;
  verification: VerificationStatus; lastVerified: string | null; verificationNote: string | null;
  history: ChangeEntry[]; admitted: AdmittedProfile[]; source: SourceInfo | null;
}

export interface Paper { title: string; year: number; url: string }
export interface Professor {
  id: string; isDemo: boolean; name: string; university: string; country: string; department: string;
  tags: string[]; profileUrl: string; labUrl: string | null; email: string | null;
  openAlexId: string | null; papers: Paper[]; lastVerified: string | null;
}
