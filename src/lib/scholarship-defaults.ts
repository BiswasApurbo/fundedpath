import type { Scholarship } from "./types";

/** A record in which every fact is unknown. Seed records override only what a source states. */
export const UNKNOWN_FACTS: Omit<Scholarship, "id" | "name" | "country" | "programme" | "degreeLevel" | "sourceUrl"> = {
  isDemo: false, university: null, studyMode: null, domainTags: ["all"], extraSourceUrls: [], portalUrl: null,
  citizenships: null, excludedCitizenships: [], requiredDegree: null, requiredBackground: null, backgroundNote: null,
  cgpaMin: null, cgpaScale: null, cgpaNote: null, ageMax: null, ageRefDate: null, ageNote: null,
  workMinHours: null, workMinYears: null, workNote: null, noRequirement: [],
  ieltsOverall: null, ieltsListening: null, ieltsReading: null, ieltsWriting: null, ieltsSpeaking: null,
  toeflAlternative: null, moiAccepted: null, moiNote: null, englishDegreeAccepted: null, scoreAfterDeadline: null, englishNote: null,
  feeType: null, feeAmount: null, feeCurrency: null, feeNote: null,
  tuitionCoverage: null, stipendProvided: null, stipendAmount: null, stipendCurrency: null, stipendPeriod: null, stipendNote: null,
  housing: null, travel: null, insurance: null, spouseSupport: null, spouseNote: null, researchFunds: null,
  yearlyTuition: null, yearlyLiving: null, yearlyInsurance: null, costCurrency: null, costNote: null,
  deadlineDate: null, deadlineTime: null, deadlineTimezone: null, deadlineNote: null,
  supervisorRequired: null, oneSupervisorOnly: null, documents: [], refereesNeeded: null, refereesWhen: null,
  verification: "unverified", lastVerified: null, verificationNote: null, history: [], admitted: [], source: null,
};

export type ScholarshipInput = Partial<Scholarship> &
  Pick<Scholarship, "id" | "name" | "country" | "programme" | "degreeLevel" | "sourceUrl">;
export const makeScholarship = (s: ScholarshipInput): Scholarship => ({ ...UNKNOWN_FACTS, ...s });
