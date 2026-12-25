/**
 * SOURCED RECORDS. Every non-null value was read on an official page on SEED_DATE, except where
 * verificationNote says a value came from an official page seen only through a search index.
 * Anything not found is left out, which stores null and displays "Not verified".
 *
 * "verified" is used only when every filled field was read directly from the official page AND
 * deadline, citizenship, tuition and stipend are all known without conflict.
 */
import type { ScholarshipInput } from "../lib/scholarship-defaults";

export const SEED_DATE = "2026-12-25";

const SI_COUNTRIES = "Armenia,Azerbaijan,Bangladesh,Belarus,Bolivia,Brazil,Colombia,Ecuador,Egypt,Ethiopia,Georgia,Guatemala,Indonesia,Iraq,Jordan,Kenya,Liberia,Malaysia,Mexico,Moldova,Morocco,Nigeria,Peru,Philippines,Rwanda,Senegal,South Africa,Tanzania,Thailand,Uganda,Ukraine,Uzbekistan,Vietnam,Zambia".split(",");
const COMMONWEALTH = "Bangladesh,Belize,Botswana,Dominica,Eswatini,Fiji,Gabon,Gambia,Ghana,Grenada,Guyana,India,Jamaica,Kenya,Kiribati,Lesotho,Malawi,Malaysia,Maldives,Mauritius,Montserrat,Mozambique,Namibia,Nauru,Nigeria,Pakistan,Papua New Guinea,Rwanda,Saint Helena,Saint Lucia,Saint Vincent and the Grenadines,Samoa,Sierra Leone,Solomon Islands,South Africa,Sri Lanka,Tanzania,Togo,Tonga,Tuvalu,Uganda,Vanuatu,Zambia".split(",");
// Sending Partners for full-degree programmes, read from the 2027/28 calls.
const SH_PARTNERS = "Egypt,Argentina,Belize,Venezuela,Bosnia and Herzegovina,Brunei,Burkina Faso,DR Congo,Sri Lanka,Dominican Republic,Ethiopia,Nigeria,Georgia,Bolivia,Brazil,Chile,Colombia,Costa Rica,Cuba,El Salvador,Honduras,Mexico,Panama,Paraguay,Peru,Uruguay,Iran,Pakistan,Japan,Bahrain,Cambodia,Morocco,Thailand,Kyrgyzstan,Laos,Lebanon,Malaysia,Mongolia,Montenegro,Palestine,Algeria,Bangladesh,Burundi,China,Albania,Angola,Armenia,Azerbaijan,Belarus,Botswana,Cabo Verde,Chad,Ecuador,Equatorial Guinea,Gambia,Ghana,Guinea-Bissau,India,Indonesia,Iraq,Kazakhstan,Kenya,South Korea,Kosovo,Liberia,Madagascar,Maldives,Mauritius,Moldova,Mozambique,North Macedonia,Rwanda,Serbia,Seychelles,Sierra Leone,Singapore,Marshall Islands,Philippines,Sudan,Tajikistan,Tunisia,Türkiye,Uganda,Uzbekistan,Yemen,Russia,Saint Lucia,Vietnam,Eritrea,Israel,Libya,Oman,Syria,Taiwan,Jordan,Turkmenistan,Ukraine,United Arab Emirates,Tanzania".split(",");

const KAUST_COMMON = {
  university: "King Abdullah University of Science and Technology", country: "Saudi Arabia",
  sourceUrl: "https://admissions.kaust.edu.sa/how-to-apply/entry-requirements",
  extraSourceUrls: ["https://admissions.kaust.edu.sa/fees-funding", "https://www.kaust.edu.sa/en/study/applying-to-kaust"],
  domainTags: ["computing", "mathematics", "electrical", "mechanical", "physical-sciences", "life-sciences", "environmental"],
  citizenships: ["all"], cgpaMin: 3.0, cgpaScale: 4.0,
  cgpaNote: "Official page: about 90% of admitted applicants have a GPA above 3.3 and 75% above 3.5.",
  noRequirement: ["age", "work"], ageNote: "At least 18 on entry; no upper limit is listed.",
  requiredBackground: ["computing", "mathematics", "electrical", "civil", "mechanical", "physical-sciences", "life-sciences"],
  backgroundNote: "Your previous degree must be in a subject relevant to the programme you choose.",
  ieltsOverall: 7, ieltsListening: 6.5, ieltsReading: 6.5, ieltsWriting: 6.5, ieltsSpeaking: 6.5,
  toeflAlternative: "TOEFL iBT 5 overall with at least 4.5 per section (1–6 scale)",
  moiAccepted: "no", moiNote: "The only listed waivers are in-person degrees from the US, Canada, UK, Ireland, Australia or New Zealand, or a KAUST degree.",
  scoreAfterDeadline: "yes", englishNote: "You can apply without a score, but must meet the minimum before enrolment. KAUST encourages sending scores with the application.",
  tuitionCoverage: 100, stipendProvided: true, stipendCurrency: "USD", stipendPeriod: "year",
  housing: "yes", travel: "yes", insurance: "yes", spouseSupport: "partial",
  spouseNote: "2-bed accommodation for married students; health insurance for eligible dependents living on campus",
  researchFunds: "partial",
  deadlineDate: "2027-01-03", deadlineNote: "Fall 2027 admission. The page gives no closing time.",
  documents: ["University transcripts with grading scale", "CV", "Statement of purpose (about 750 words)", "Contact details of 3 referees", "English test score (if available)", "Passport page copy"],
  refereesNeeded: 3, refereesWhen: "Enter their institutional email addresses in the form; ask them before you apply.",
  verification: "verified", lastVerified: SEED_DATE,
} satisfies Partial<ScholarshipInput>;

const SH_COMMON = {
  university: "Hungarian host institutions", country: "Hungary",
  extraSourceUrls: ["https://apply.stipendiumhungaricum.hu/news/new/142-application-deadline-extended-1-february-2027-important-updates-applicants"],
  portalUrl: "https://apply.stipendiumhungaricum.hu/", citizenships: SH_PARTNERS, excludedCitizenships: ["Hungary"],
  cgpaNote: "Academic minimums are set by each host institution.",
  moiAccepted: "conditional", moiNote: "If your previous degree was taught in the study language, you can upload proof of that; the host institution decides the level it needs.",
  englishDegreeAccepted: "conditional", englishNote: "The minimum level is set by each host institution.",
  feeType: "free", feeNote: "The call states that applying has no additional costs.",
  tuitionCoverage: 100, stipendProvided: true, stipendCurrency: "HUF", stipendPeriod: "month",
  housing: "partial", insurance: "yes", spouseSupport: "no", spouseNote: "The call says nothing additional is given to family members",
  deadlineDate: "2027-02-01", deadlineTime: "14:00", deadlineTimezone: "Europe/Budapest",
  deadlineNote: "Extended from 15 January 2027. Your national Sending Partner also has its own nomination step: check its deadline.",
  lastVerified: SEED_DATE, verification: "verified",
} satisfies Partial<ScholarshipInput>;

const GATES_COMMON = {
  university: "University of Cambridge", country: "United Kingdom",
  sourceUrl: "https://www.gatescambridge.org/apply/eligibility/",
  extraSourceUrls: ["https://www.gatescambridge.org/programme/the-scholarship/", "https://www.gatescambridge.org/apply/timeline/"],
  domainTags: ["all"], requiredBackground: ["all"], citizenships: ["all"], excludedCitizenships: ["United Kingdom"],
  tuitionCoverage: 100, stipendProvided: true, stipendAmount: 23152, stipendCurrency: "GBP", stipendPeriod: "year",
  stipendNote: "2026-27 rate for 12 months; pro rata for shorter courses",
  travel: "yes", insurance: "yes", spouseSupport: "partial", spouseNote: "Discretionary child allowance; no funding for a partner",
  researchFunds: "partial",
  deadlineDate: "2027-01-06", deadlineTime: "23:59", deadlineTimezone: "Europe/London",
  deadlineNote: "This is the later of two dates. Some courses closed on 8 December 2026: check your course in the Cambridge Course Directory.",
  lastVerified: SEED_DATE, verification: "unverified",
  verificationNote: "The deadline depends on your course, and course-level English and grade rules are set by Cambridge.",
} satisfies Partial<ScholarshipInput>;

const EIFFEL_COMMON = {
  university: "French higher education institutions", country: "France",
  sourceUrl: "https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program",
  extraSourceUrls: ["https://www.campusfrance.org/system/files/medias/documents/2026-10/reglementation_bourse_eiffel_2027_EN.pdf", "https://www.campusfrance.org/en/tuition-fees-France"],
  citizenships: ["all"], excludedCitizenships: ["France"], domainTags: ["all"],
  tuitionCoverage: 0, stipendProvided: true, stipendCurrency: "EUR", stipendPeriod: "month",
  travel: "yes", insurance: "yes", housing: "no", costCurrency: "EUR", yearlyInsurance: 0,
  deadlineDate: "2027-01-06", deadlineNote: "This is the date by which the French institution must submit your file. You cannot apply yourself, and the institution's own deadline is earlier.",
  lastVerified: SEED_DATE, verification: "unverified",
  verificationNote: "Your real deadline is set by the institution that nominates you. Priority fields apply: check the regulations.",
} satisfies Partial<ScholarshipInput>;

const CSC_COMMON = {
  university: "Chinese universities", country: "China",
  sourceUrl: "https://be.china-embassy.gov.cn/eng/sghd/202611/t20261105_12053435.htm",
  extraSourceUrls: ["https://www.campuschina.org/"], portalUrl: "https://www.campuschina.org/",
  domainTags: ["all"], requiredBackground: ["all"], citizenships: ["all"], excludedCitizenships: ["China"],
  englishNote: "Chinese-taught programmes need HSK Level 4. For other languages, each university sets its own requirement.",
  deadlineNote: "Set by the receiving agency (embassy or university) in your country.",
  documents: ["CSC application form", "Passport home page", "Notarized highest diploma", "Academic transcripts", "Language certificate", "Pre-admission document", "Study plan or research proposal (800+ words)", "2 recommendation letters", "Foreigner Physical Examination Form"],
  refereesNeeded: 2, refereesWhen: "Letters from professors or associate professors are uploaded with the application.",
  lastVerified: SEED_DATE, verification: "unverified",
  verificationNote: "Read from the 2027/28 notice of the Chinese embassy in Belgium. The CSC site could not be opened, and funding amounts were not found on an official page.",
} satisfies Partial<ScholarshipInput>;

export const SCHOLARSHIPS: ScholarshipInput[] = [
  { ...KAUST_COMMON, id: "kaust-fellowship-ms", name: "KAUST Fellowship (MS)", programme: "Master of Science, 17 subjects", degreeLevel: "MSc", studyMode: "either", requiredDegree: "bachelor", stipendAmount: 20000 },
  { ...KAUST_COMMON, id: "kaust-fellowship-phd", name: "KAUST Fellowship (PhD)", programme: "PhD, 16 subjects", degreeLevel: "PhD", studyMode: "thesis", requiredDegree: "master", stipendAmount: 25000, stipendNote: "Lowest published figure; the range is USD 25,000–30,000" },
  {
    id: "ista-phd", name: "ISTA PhD Program", university: "Institute of Science and Technology Austria", country: "Austria",
    programme: "Interdisciplinary PhD with lab rotations", degreeLevel: "PhD", studyMode: "thesis",
    domainTags: ["computing", "mathematics", "physical-sciences", "life-sciences"],
    sourceUrl: "https://phd.pages.ista.ac.at/phd-application-admission/", extraSourceUrls: ["https://phd.pages.ist.ac.at/phd-program-faq-2/"],
    citizenships: ["all"], requiredDegree: "bachelor", requiredBackground: ["computing", "mathematics", "physical-sciences", "life-sciences"],
    backgroundNote: "Demonstrated research experience is required.",
    noRequirement: ["cgpa", "english", "age", "work"], cgpaNote: "No fixed minimum. ISTA expects roughly a top 15% GPA, varying by institution and country.",
    englishNote: "No formal IELTS, CPE or TOEFL proof is required; your English is assessed at interview.",
    tuitionCoverage: 100, stipendProvided: true, stipendNote: "Paid as a salary with full social security; no figure is stated on the pages read",
    housing: "no", travel: "no", insurance: "yes", researchFunds: "partial",
    deadlineDate: "2027-01-08", deadlineTime: "15:00", deadlineTimezone: "Europe/Vienna",
    supervisorRequired: false, oneSupervisorOnly: false,
    documents: ["Statement of purpose", "Transcripts and diplomas for all degrees", "Contact details of 3 referees"],
    refereesNeeded: 3, refereesWhen: "Letters are due by 12 January 2027, 23:59 CET.",
    lastVerified: SEED_DATE, verification: "verified",
  },
  {
    ...SH_COMMON, id: "stipendium-hungaricum-masters", name: "Stipendium Hungaricum (Master's)", programme: "Master's programmes at Hungarian universities", degreeLevel: "MSc", studyMode: "either",
    sourceUrl: "https://apply.stipendiumhungaricum.hu/contents/content/18-call-applications---babsc-mamsc",
    requiredDegree: "bachelor", stipendAmount: 43700, stipendNote: "The call warns that this only contributes to living costs",
    documents: ["Motivation letter (at least 1 page)", "Proof of language proficiency", "Transcript and degree certificate", "Medical certificate", "Passport copy", "Statement for Application"],
  },
  {
    ...SH_COMMON, id: "stipendium-hungaricum-phd", name: "Stipendium Hungaricum (PhD)", programme: "Doctoral programmes at Hungarian universities", degreeLevel: "PhD", studyMode: "thesis",
    sourceUrl: "https://apply.stipendiumhungaricum.hu/contents/content/19-call-applications---doctoral",
    requiredDegree: "master", stipendAmount: 140000, stipendNote: "First four semesters; HUF 180,000 in the last four",
    documents: ["Motivation letter", "Research plan", "Letter of recommendation", "Supervisor statement (if the doctoral school asks)", "Proof of language proficiency", "Transcript and degree certificate", "Medical certificate", "Passport copy"],
  },
  { ...GATES_COMMON, id: "gates-cambridge-masters", name: "Gates Cambridge Scholarship (one-year postgraduate)", programme: "Full-time one-year postgraduate courses", degreeLevel: "MSc", documents: ["Cambridge course application", "Gates Cambridge statement", "2 academic references", "Gates Cambridge reference"], refereesNeeded: 3, refereesWhen: "Two academic references plus one Gates Cambridge reference." },
  { ...GATES_COMMON, id: "gates-cambridge-phd", name: "Gates Cambridge Scholarship (PhD)", programme: "PhD in any subject", degreeLevel: "PhD", studyMode: "thesis", documents: ["Cambridge course application", "Research proposal", "Gates Cambridge statement", "2 academic references", "Gates Cambridge reference"], refereesNeeded: 3, refereesWhen: "Two academic references plus one Gates Cambridge reference." },
  {
    id: "commonwealth-masters", name: "Commonwealth Master's Scholarship", university: "UK universities", country: "United Kingdom",
    programme: "One-year taught Master's under six development themes", degreeLevel: "MSc", studyMode: "coursework",
    sourceUrl: "https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/", citizenships: COMMONWEALTH,
    requiredDegree: "bachelor", cgpaNote: "Upper second-class (2:1) honours, or lower second plus a relevant postgraduate degree. No official CGPA equivalent is given.",
    noRequirement: ["age"], ageNote: "The page states there is no age limit.",
    feeType: "free", tuitionCoverage: 100, stipendProvided: true, stipendAmount: 1712, stipendCurrency: "GBP", stipendPeriod: "month", stipendNote: "GBP 2,000 in the London area",
    travel: "yes", spouseSupport: "partial", spouseNote: "Child allowance only for widowed, divorced or single parents; no fares for dependants", researchFunds: "partial",
    deadlineDate: "2026-10-20", deadlineTime: "16:00", deadlineTimezone: "Europe/London", deadlineNote: "The 2027/28 round is closed. You must also apply to a national nominator.",
    documents: ["Proof of citizenship", "Full transcripts", "2 references on letterhead", "Development Impact statement", "Plan of study", "Personal statement"],
    refereesNeeded: 2, refereesWhen: "You collect the letters and upload them before the deadline.",
    lastVerified: SEED_DATE, verification: "verified",
  },
  {
    id: "si-global-professionals", name: "SI Scholarship for Global Professionals", university: "Swedish universities", country: "Sweden",
    programme: "Eligible Master's programmes in governance, public health, entrepreneurship and STEM", degreeLevel: "MSc",
    domainTags: ["governance", "public-health", "entrepreneurship", "computing", "mathematics", "electrical", "civil", "mechanical", "physical-sciences", "life-sciences"],
    sourceUrl: "https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/", citizenships: SI_COUNTRIES,
    workMinHours: 3000, workNote: "From at most three employers, before February 2027. Different rules apply to some citizenships. You must also show leadership experience.",
    tuitionCoverage: 100, stipendProvided: true, stipendAmount: 12000, stipendCurrency: "SEK", stipendPeriod: "month",
    travel: "yes", insurance: "no", spouseSupport: "no", spouseNote: "No additional grants for family members",
    deadlineDate: "2027-02-24", deadlineTime: "14:59", deadlineTimezone: "Europe/Stockholm", deadlineNote: "The portal opens on 8 February 2027. You must apply for the Master's at University Admissions separately and earlier.",
    documents: ["CV on the SI template (max 3 pages)", "2 letters of reference on the SI template", "Proof of work and leadership experience", "Passport or national ID copy"],
    refereesNeeded: 2, refereesWhen: "Signed and stamped letters are uploaded with the application.",
    lastVerified: SEED_DATE, verification: "verified",
  },
  {
    id: "vliruos-icp-connect", name: "VLIR-UOS ICP Connect Scholarship", university: "Flemish universities", country: "Belgium",
    programme: "Development-related English-taught Master's", degreeLevel: "MSc", domainTags: ["agriculture", "life-sciences", "civil", "development"],
    sourceUrl: "https://www.vliruos.be/get-funded/study-scholarships", ageMax: 35, ageRefDate: "2027-01-01", ageNote: "45 for advanced Master's programmes",
    noRequirement: ["work"], workNote: "Not required, though candidates in education, government or civil society are preferred.",
    tuitionCoverage: 100, stipendProvided: true, stipendNote: "Covers living expenses; no figure is stated on the page read", housing: "yes", travel: "yes", insurance: "yes",
    deadlineNote: "Each programme sets its own deadline.", lastVerified: SEED_DATE, verification: "unverified",
    verificationNote: "Limited to nationals of 25 countries. The list was not on the page read, so check that yours is included.",
  },
  { ...EIFFEL_COMMON, id: "eiffel-masters", name: "France Excellence Eiffel (Master's)", programme: "Master's at a nominating French institution", degreeLevel: "MSc", stipendAmount: 1200, ageMax: 29, yearlyTuition: 3950, costNote: "Tuition is the 2026–27 non-EU rate at public institutions; others charge more, and some waive it. Living costs were not found on an official page." },
  { ...EIFFEL_COMMON, id: "eiffel-phd", name: "France Excellence Eiffel (PhD)", programme: "Doctorate at a nominating French institution", degreeLevel: "PhD", studyMode: "thesis", stipendAmount: 2000, ageMax: 35, yearlyTuition: 398, costNote: "Tuition is the 2026–27 public rate. Living costs were not found on an official page." },
  {
    id: "mext-research-embassy", name: "MEXT Scholarship: Research Students (embassy route)", university: "Japanese universities", country: "Japan",
    programme: "Graduate research, leading to Master's or doctoral study", degreeLevel: "MSc", studyMode: "thesis",
    sourceUrl: "https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/", ageMax: 34, ageNote: "Must be under 35; the reference date is in the yearly guideline.",
    tuitionCoverage: 100, stipendProvided: true, stipendAmount: 143000, stipendCurrency: "JPY", stipendPeriod: "month", stipendNote: "Lowest listed figure; the page gives JPY 143,000–145,000",
    travel: "yes", deadlineNote: "Set by the Japanese embassy in your country.", lastVerified: SEED_DATE, verification: "unverified",
    verificationNote: "The embassy page for Bangladesh could not be opened. Check it for the deadline, eligible fields and documents.",
  },
  { ...CSC_COMMON, id: "csc-masters", name: "Chinese Government Scholarship (Master's)", programme: "Master's at Chinese universities", degreeLevel: "MSc", requiredDegree: "bachelor", ageMax: 34 },
  { ...CSC_COMMON, id: "csc-phd", name: "Chinese Government Scholarship (PhD)", programme: "Doctoral study at Chinese universities", degreeLevel: "PhD", studyMode: "thesis", requiredDegree: "master", ageMax: 39 },
  {
    id: "daad-epos", name: "DAAD EPOS: Development-Related Postgraduate Courses", university: "German universities", country: "Germany",
    programme: "Selected development-related Master's courses", degreeLevel: "MSc", domainTags: ["development", "economics", "civil", "agriculture", "public-health", "governance"],
    sourceUrl: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?detail=50076777",
    requiredDegree: "bachelor", workMinYears: 2, workNote: "Related professional experience after the first degree. The degree should normally be no more than six years old.",
    cgpaNote: "Far above average results (upper third). No CGPA figure is given.",
    stipendProvided: true, stipendAmount: 992, stipendCurrency: "EUR", stipendPeriod: "month", stipendNote: "Listed rate for graduates; may change for 2027",
    deadlineNote: "Each course sets its own deadline.", lastVerified: null, verification: "unverified",
    verificationNote: "Read only through a search index of daad.de because the page could not be opened directly. Tuition and nationality rules were not confirmed.",
  },
  {
    id: "oist-phd", name: "OIST PhD Program", university: "Okinawa Institute of Science and Technology", country: "Japan",
    programme: "Five-year PhD with lab rotations", degreeLevel: "PhD", studyMode: "thesis", domainTags: ["computing", "mathematics", "physical-sciences", "life-sciences"],
    sourceUrl: "https://www.oist.jp/admissions", deadlineDate: "2026-11-15", deadlineNote: "The application period ran from 31 July to 15 November 2026.",
    supervisorRequired: null, lastVerified: SEED_DATE, verification: "unverified",
    verificationNote: "The official page says the programme is fully funded, but the pages listing amounts and requirements could not be read.",
  },
  {
    id: "erasmus-mundus", name: "Erasmus Mundus Joint Masters", university: "University consortia across Europe", country: "Multiple (Europe)",
    programme: "Any programme in the Erasmus Mundus catalogue", degreeLevel: "MSc",
    sourceUrl: "https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters",
    extraSourceUrls: ["https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-2/erasmus-mundus", "https://www.eacea.ec.europa.eu/scholarships/emjmd-catalogue_en"],
    citizenships: ["all"], stipendProvided: true, stipendAmount: 1400, stipendCurrency: "EUR", stipendPeriod: "month", stipendNote: "Meant to cover travel, visa, installation and living costs",
    deadlineNote: "Every programme sets its own deadline, English requirement and documents.", lastVerified: SEED_DATE, verification: "unverified",
    verificationNote: "This record covers the scheme, not one programme. Open the catalogue and check your programme's page.",
  },
];
