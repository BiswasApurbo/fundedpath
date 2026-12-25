# FundedPath

Enter your profile once. See every scholarship you are actually eligible for, with the proof, the deadline, and the exact reason if you are not.

FundedPath is for students applying for a funded Master's or PhD abroad. The first focus is Bangladeshi citizens, in any field. Every verdict (eligible, fully funded, match score, cost) is computed from structured records by tested code, and the reasons are always visible.

## Run it

Needs Node 22.13 or newer. No API keys, no account, no `.env` file.

```bash
npm install && npm run db:seed && npm run dev
```

Open http://localhost:3000, go to **Profile**, and press **Load demo profile** to try it with a fictional student.

| Command | What it does |
| --- | --- |
| `npm run db:seed` | Creates the SQLite database and loads all records. It resets the records. Corrections in `data/edits.json` are applied again; reviews not saved with `refresh -- --write-state` are lost. |
| `npm test` | Unit tests |
| `npm run typecheck`, `npm run lint`, `npm run build` | The other checks CI runs |
| `npm run measure`, `npm run bench` | Page sizes of a production build, and engine speed |
| `npm run refresh` | Checks every official source once |
| `npm run refresh -- --write-state` | The same, and saves the result to `data/refresh-state.json` |

## Features

| Route | What you can do |
| --- | --- |
| `/profile` | Fill in the profile vault, import a CV (PDF or text) and confirm each item, export and import everything, with or without attached files |
| `/scholarships` | Search with typo tolerance and short forms ("ML", "UK", "without IELTS"), share a filter link, save a search and get in-app alerts |
| `/scholarships/[id]` | Verdict per rule, funding lines, IELTS minimums beside your scores, cost estimate, document checklist, sources and history |
| `/eligibility` | All verdicts, what one improvement would unlock, what-if sliders, Reach / Match / Safe shortlist |
| `/professors` | Faculty matches with reasons, a strictness setting, live papers from OpenAlex, outreach status |
| `/compare` | Up to three scholarships side by side |
| `/documents` | Store each document once with its expiry date; checklists tick themselves; file size and format advice |
| `/cv` | Three templates, tailoring by reordering, keyword coverage, ATS check, PDF, Word and LaTeX export |
| `/statement` | Five-section outline with questions and your own facts, word targets, checks, saved versions. You write every sentence |
| `/referees` | Who agreed, what they still need, when each letter is due, reminder drafts |
| `/mail` | Eight email templates, guardrails, unsupported-claim flags, outreach tracker. It only drafts |
| `/interview` | Common questions shaped by the record, talking points from your profile, recent papers of matched professors |
| `/costs` | Tuition, living, insurance, visa and travel for the first year, in local currency and BDT |
| `/offers` | Compare offer letters line by line, with totals only when nothing is missing |
| `/visa` | Steps, dates, fees and work rules per country, each with its official source |
| `/tracker` | Status pipeline, documents, referees, month calendar, conflict warnings, `.ics` export |
| `/review` | Records to re-check first, completeness scores, flagged changes, sourced corrections |
| `/settings` | Module toggles, currency display, backups, demo data, Bangla explanations |

## Data honesty

- A fact that was not found on an official page is stored as `null` and shown as **Not verified**. It is never guessed.
- An unknown fact never produces a confident verdict. "Eligible" needs every rule to be known and met. "Fully Funded" needs 100% tuition **and** a stipend; if either is unknown, the verdict is "Not verified".
- The seed has **18 sourced records: 7 verified and 11 unverified**. "Verified" means every filled field was read directly on the official page, and deadline, citizenship, tuition and stipend are all known. It does not mean every field is filled.
- Facts were read on **25 December 2026** and will go out of date. A verified record older than 90 days is shown as stale.
- The DAAD page could not be opened directly, so that record rests on an official page seen through a search index. It says so on its page.
- Three demo scholarships and two demo professors are fictional. They live in `src/data/demo.ts`, are marked `[Demo]`, and are hidden until you turn them on in Settings.
- No real admitted profiles are included, because none could be sourced. The feature exists and always shows "Self-reported, unverified".
- Visa, money and work rules in `src/data/country-guides.ts` were read on official pages on 25 December 2026. Germany's blocked-account amount and work limit, and everything for Saudi Arabia and China, could not be confirmed and say so.
- Professor emails appear only when the official profile page lists them. The list covers six people at KAUST and ISTA, mostly in computing.

**Always confirm on the official page before you apply.**

## How it works

```
src/data/       sourced records, demo records, professors, country guides
data/           state of the hourly checker, and corrections made in the app (created on first use)
prisma/         schema and seed
src/lib/        pure logic: eligibility, funding, cgpa, deadline, professor-match, documents, referees,
                statement, interview, costs, visa, search, alerts, cv/, cv-import, mail, refresh, quality, edits
src/lib/store   the browser-only profile and tracking data (localStorage, validated with zod)
src/components/ client views; src/app/ routes and API
public/sw.js    keeps the last copy of each page for offline use
scripts/        source checker used by the workflow, measuring tools
```

Scholarship facts come from the database. The profile never leaves the browser: verdicts, CVs and emails are computed on the client. The server makes three kinds of outside request: stored official pages, OpenAlex (by author id) and exchange rates. If OpenAlex or the rate service is down, the app shows saved papers and original currencies.

### Source checks

The checker fetches each record's main official page, removes markup and scripts, and hashes each line. If a page differs from the reviewed version, it is fetched again, and only lines that are the same in both fetches count. A real change marks the record "Source changed" with a short summary. **It never edits facts.** A person reads the page and then approves or dismisses the change on `/review`. If a fact changed, correct it on the same page.

For seven records, patterns also read single facts from the page text, such as the deadline or the stipend. When the page and our record differ, both values are shown to the reviewer. Nothing is applied without a person.

**Corrections** need the official https page where the fact was read. Each one is stored with its source, date and old value, added to the record's history, and written to `data/edits.json` when you run the app locally. Commit that file to publish it. A record can be stamped as verified only when its deadline, citizenship rule, tuition cover and stipend are known.

The app stores line hashes and a short excerpt of new text, not full pages. Pages that block bots or need JavaScript are reported as unreachable. For PDFs, any change to the file counts.

## Deploy on Vercel

1. Import the repository at https://vercel.com/new and keep the defaults. `vercel-build` seeds the database and builds.
2. Optional: set `NEXT_PUBLIC_SITE_URL` to your domain, and `ADMIN_TOKEN` to a long random value to allow reviews and corrections on the live site.

Without a hosted database, the seeded SQLite file ships with the deployment. Reading works fully. Checks, reviews and corrections made on the live site are temporary, and the page says so. The hourly workflow keeps the lasting record in the repository, and each saved change triggers a new deployment.

### Hosted database

- **Turso**: set `DATABASE_URL=libsql://…` and `DATABASE_AUTH_TOKEN`. Create the tables first with the output of `npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script`, because `prisma db push` works on local files only. Then run `npx tsx prisma/seed.ts`, and change `vercel-build` to `next build` so that a deployment does not reset your data.
- **Supabase, Neon or other Postgres**: change `provider = "sqlite"` to `"postgresql"` in `prisma/schema.prisma`, and swap `PrismaLibSql` for `PrismaPg` from `@prisma/adapter-pg` in `src/lib/db.ts`. The schema uses no SQLite-only types. This path is designed for but has not been tested.

### Hourly workflow

`.github/workflows/refresh.yml` runs every hour and can be started by hand under **Actions → Check official sources → Run workflow**. It needs no secrets. It commits only when a page or review status changed. GitHub can delay scheduled runs, and it pauses them after 60 days without repository activity.

## Adding real accounts later

Everything personal sits in one validated object behind `src/lib/store.ts`. To add accounts, use an auth library such as Auth.js, add a `User` table with that object as JSON, and replace `load` and `update` with API calls. The logic modules take a plain profile and need no change.

## Decisions and additions

Decisions where the brief left room:

- **Verdict wording.** A record with unknown facts is "Eligible if", with the facts to confirm. A score below the minimum is "Not eligible", unless the programme accepts late scores or MOI, when it is "Eligible if".
- **CGPA conversion** is proportional. When scales differ and the result is within 4% of the minimum, the app says it cannot be sure.
- **Match score** weights: field 35, funding 25, confirmed rules 30, target country 10. It is not a chance of admission.
- **Reach / Match / Safe** measure your margin above published minimums. Anything missing or unverified is a Reach.
- **Last safe start** is a planning estimate: 14 days, plus 2 per document, 14 for referees, 30 for supervisor contact and 30 for an English test.
- **State file in the repository** makes the hourly checker useful without a hosted database.
- **Reviewing is closed in production** unless `ADMIN_TOKEN` is set. Anyone can run a source check, limited to once per source every 10 minutes.
- **Prisma 7** is used because the matching client for version 8 was not yet the stable release.

Added beyond the brief:

- Records that share a source page are checked with one request, and page noise is filtered with a second fetch.
- You can enter your own living and insurance costs for a programme, and the verdict uses them.
- The admission-office email asks about exactly the facts that are missing from the record.
- Email edits are saved, and imports are validated before they replace anything.
- CI runs type checks, lint, tests and the build on every push.

## Upgrade decisions

The second version was judged by three questions: does it help someone apply faster, is it smoother, is it more correct?

- **Nothing is written for you.** The statement builder and interview practice show questions and facts from your profile. They never produce sentences to submit.
- **A document counts only where it fits.** A statement or reference made for one programme does not tick another programme's checklist, and an expired document does not count.
- **Unknown is never zero.** Cost and offer totals stay empty while a line is missing, and the missing lines are named.
- **Visa figures are kept out of verdicts.** They fill gaps in the cost planner only, and are labelled.
- **CV import starts with nothing ticked.** It shows what each item would replace, never guesses a month, a CGPA scale or an ambiguous date, and does not import referees.
- **Everything shortlisted or tracked is watched.** You see a changed deadline or source on your next visit. Alerts are inside the app; no email is sent.
- **One damaged value costs one entry.** Damaged saved data is repaired piece by piece after a backup. Imports, resets and CV imports also save a backup first.
- **Offline copies hold public pages only.** The network always comes first, so facts are never old while you are online.
- **New dependency:** `unpdf` (MIT) reads PDF text in the browser. It loads only when you import a PDF.

Considered and left out:

- Virtual scrolling: the lists have about 20 entries, so it would add code and no speed.
- Pattern readers for the PDF calls and for pages without regular wording. They would guess.
- Word (`.docx`) CV import, and email or push alerts.

### Measured results

Production builds of the version before the upgrade (commit `77cda59`) and after it, on the same computer. Times come from alternating runs of both versions, with the tab in front. The computer was also busy with other work, so compare the columns and do not read them as absolute speed.

| Measure | Before | After |
| --- | --- | --- |
| JavaScript for `/cv` (gzip) | 313 kB | 170 kB |
| JavaScript for `/scholarships` (gzip) | 186 kB | 178 kB |
| JavaScript for all other old routes (gzip) | 176–188 kB | 166–183 kB |
| All verdicts for 21 records, median of 4 runs | 2.0–3.2 ms | 0.8–1.2 ms |
| Gap analysis, median of 4 runs | 19.8–36.5 ms | 3.0–11.6 ms |
| One search keystroke, median | 2.3–2.4 ms | 0.9–1.0 ms |
| One what-if slider step, median | 2.7–2.9 ms | 1.2–1.3 ms |
| `/scholarships` until content is ready, median of 9 loads, two rounds | 95–144 ms | 56–97 ms |
| `/eligibility`, same method | 101–239 ms | 50–52 ms |
| `/cv`, same method | 115–118 ms | 50–51 ms |
| `/tracker`, same method | 54–67 ms | 49–55 ms |

Content-ready times use a warm cache on localhost, and the new version also serves its code from the offline cache. A first visit over a real network was not measured.

## Limits

- Eligibility covers the rules in the record. Course-level rules at a host university can be stricter.
- TOEFL alternatives are shown, but only IELTS and MOI are evaluated.
- Living costs were not found on official pages for the Eiffel records, so their total is "Cannot be estimated yet" until you enter a figure.
- PDF export uses built-in fonts that cannot draw Bangla. The app blocks that export and points to Word or LaTeX.
- The claim checker finds unsupported numbers, names and claim words. It cannot judge meaning, so read every draft.
- Visa steps cover eight countries and are a starting point. The embassy decides.
- CV import reads text PDFs with common headings. A scanned CV has no text to read, and two-column layouts can mix lines.
- Attached files live in one browser. Use "Export with files" to move them.
- The interface is in English. Bangla covers key terms only.

## Roadmap

More sourced programmes and faculty outside computing, TOEFL and PTE evaluation, accounts with sync, a Bangla interface, and a source for every single field.

## License

MIT
