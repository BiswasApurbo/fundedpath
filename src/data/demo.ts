/** DEMO DATA. Fictional universities, people and results, used to show features. Hidden unless enabled in Settings. */
import type { ScholarshipInput } from "../lib/scholarship-defaults";
import type { Professor } from "../lib/types";

const base = {
  isDemo: true, country: "Demoland", citizenships: ["all"], requiredBackground: ["all"], noRequirement: ["age", "work"],
  verification: "unverified", verificationNote: "Demo record. This programme does not exist.",
} satisfies Partial<ScholarshipInput>;

export const DEMO_SCHOLARSHIPS: ScholarshipInput[] = [
  {
    ...base, id: "demo-moi-masters", name: "[Demo] Northfield MOI-friendly Master's", university: "Northfield Demo University", programme: "MSc Applied Computing", degreeLevel: "MSc", studyMode: "coursework",
    domainTags: ["computing", "data-science"], sourceUrl: "https://example.com/demo-moi", requiredDegree: "bachelor", cgpaMin: 2.75, cgpaScale: 4,
    ieltsOverall: 6, ieltsListening: 5.5, ieltsReading: 5.5, ieltsWriting: 5.5, ieltsSpeaking: 5.5, moiAccepted: "yes", scoreAfterDeadline: "no",
    feeType: "free", tuitionCoverage: 50, stipendProvided: false, housing: "no", travel: "no", insurance: "no", spouseSupport: "no",
    yearlyTuition: 8000, yearlyLiving: 9000, yearlyInsurance: 600, costCurrency: "USD", deadlineDate: "2027-03-31", deadlineTime: "23:59", deadlineTimezone: "UTC",
    documents: ["Transcript", "MOI certificate", "CV"], refereesNeeded: 2, refereesWhen: "Before submission",
    admitted: [{ isDemo: true, degree: "BSc (fictional)", cgpaRange: "3.2–3.4 / 4.0", englishScore: "MOI", publications: 0, outcome: "Admitted (fictional)", year: 2026, sourceUrl: null }],
  },
  {
    ...base, id: "demo-one-supervisor-phd", name: "[Demo] Lakeside PhD with one-supervisor rule", university: "Lakeside Demo Institute", programme: "PhD Computer Vision", degreeLevel: "PhD", studyMode: "thesis",
    domainTags: ["computer-vision", "ai-ml"], sourceUrl: "https://example.com/demo-phd", requiredDegree: "bachelor", cgpaMin: 3.3, cgpaScale: 4,
    ieltsOverall: 6.5, ieltsListening: 6, ieltsReading: 6, ieltsWriting: 6, ieltsSpeaking: 6, moiAccepted: "conditional", moiNote: "Accepted if the supervisor agrees.", scoreAfterDeadline: "yes",
    feeType: "paid", feeAmount: 50, feeCurrency: "USD", tuitionCoverage: 100, stipendProvided: true, stipendAmount: 1500, stipendCurrency: "USD", stipendPeriod: "month",
    housing: "partial", travel: "yes", insurance: "yes", spouseSupport: "yes", deadlineDate: "2027-04-15", deadlineTime: "17:00", deadlineTimezone: "UTC",
    supervisorRequired: true, oneSupervisorOnly: true, documents: ["Research proposal", "Transcript", "CV", "Supervisor acceptance"], refereesNeeded: 2, refereesWhen: "After submission",
  },
  {
    ...base, id: "demo-self-funded", name: "[Demo] Harbour self-funded MBA", university: "Harbour Demo School", programme: "MBA", degreeLevel: "MSc", studyMode: "coursework",
    domainTags: ["business"], sourceUrl: "https://example.com/demo-mba", requiredDegree: "bachelor", cgpaMin: 2.5, cgpaScale: 4, ieltsOverall: 6.5, ieltsListening: 6, ieltsReading: 6, ieltsWriting: 6, ieltsSpeaking: 6,
    moiAccepted: "no", scoreAfterDeadline: "no", feeType: "waivable", feeAmount: 80, feeCurrency: "USD", feeNote: "Waiver for demonstrated need",
    tuitionCoverage: 0, stipendProvided: false, housing: "no", travel: "no", insurance: "no", spouseSupport: "no",
    yearlyTuition: 15000, yearlyLiving: 10000, yearlyInsurance: 800, costCurrency: "USD", deadlineDate: "2027-04-10", documents: ["Transcript", "CV", "Essay"],
  },
];

export const DEMO_PROFESSORS: Professor[] = [
  { id: "demo-prof-lakeside-1", isDemo: true, name: "[Demo] Dr. Example One", university: "Lakeside Demo Institute", country: "Demoland", department: "Vision Lab", tags: ["computer-vision", "ai-ml"], profileUrl: "https://example.com/demo-one", labUrl: "https://example.com/demo-lab", email: null, openAlexId: null, papers: [{ title: "A Fictional Paper on Crop Disease Detection", year: 2026, url: "https://example.com/demo-paper-1" }], lastVerified: null },
  { id: "demo-prof-lakeside-2", isDemo: true, name: "[Demo] Dr. Example Two", university: "Lakeside Demo Institute", country: "Demoland", department: "Language Lab", tags: ["nlp"], profileUrl: "https://example.com/demo-two", labUrl: null, email: null, openAlexId: null, papers: [{ title: "A Fictional Paper on Low-Resource Translation", year: 2023, url: "https://example.com/demo-paper-2" }], lastVerified: null },
];
