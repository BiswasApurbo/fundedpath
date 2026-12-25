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
| `npm run db:seed` | Creates the SQLite database and loads all records. It resets the database, so reviews made locally and not exported are lost. |
| `npm test` | Unit tests |
| `npm run typecheck`, `npm run lint`, `npm run build` | The other checks CI runs |
| `npm run refresh` | Checks every official source once |
| `npm run refresh -- --write-state` | The same, and saves the result to `data/refresh-state.json` |

## Features

| Route | What you can do |
| --- | --- |
| `/profile` | Fill in the profile vault, see what is missing, export and import JSON, load the demo profile |
| `/scholarships` | Search, filter and sort, with a match score and its reasons |
| `/scholarships/[id]` | Verdict per rule, funding lines, IELTS minimums beside your scores, cost estimate, document checklist, sources and history |
| `/eligibility` | All verdicts, what one improvement would unlock, what-if sliders, Reach / Match / Safe shortlist |
| `/professors` | Faculty matches with reasons, a strictness setting, live papers from OpenAlex, outreach status |
| `/cv` | Three templates, tailoring by reordering, keyword coverage, ATS check, PDF, Word and LaTeX export |
| `/mail` | Seven email templates, guardrails, unsupported-claim flags, outreach tracker |
| `/tracker` | Status pipeline, documents, referees, month calendar, conflict warnings, `.ics` export |
| `/compare` | Up to three scholarships side by side |
| `/review` | Source checks and flagged changes |
| `/settings` | Module toggles, currency display, demo data, Bangla explanations |

## Data honesty

- A fact that was not found on an official page is stored as `null` and shown as **Not verified**. It is never guessed.
- An unknown fact never produces a confident verdict. "Eligible" needs every rule to be known and met. "Fully Funded" needs 100% tuition **and** a stipend; if either is unknown, the verdict is "Not verified".
- The seed has **18 sourced records: 7 verified and 11 unverified**. "Verified" means every filled field was read directly on the official page, and deadline, citizenship, tuition and stipend are all known. It does not mean every field is filled.
- Facts were read on **25 December 2026** and will go out of date. A verified record older than 90 days is shown as stale.
- The DAAD page could not be opened directly, so that record rests on an official page seen through a search index. It says so on its page.
- Three demo scholarships and two demo professors are fictional. They live in `src/data/demo.ts`, are marked `[Demo]`, and are hidden until you turn them on in Settings.
- No real admitted profiles are included, because none could be sourced. The feature exists and always shows "Self-reported, unverified".
- Professor emails appear only when the official profile page lists them. The list covers six people at KAUST and ISTA, mostly in computing.

**Always confirm on the official page before you apply.**

## How it works

```
src/data/       sourced records, demo records, professors
prisma/         schema and seed
src/lib/        pure logic: eligibility, funding, cgpa, deadline, professor-match, cv/, mail, refresh, ics
src/lib/store   the browser-only profile and tracking data (localStorage, validated with zod)
src/components/ client views; src/app/ routes and API
scripts/        source checker used by the workflow
```

Scholarship facts come from the database. The profile never leaves the browser: verdicts, CVs and emails are computed on the client. The server makes three kinds of outside request: stored official pages, OpenAlex (by author id) and exchange rates. If OpenAlex or the rate service is down, the app shows saved papers and original currencies.

### Source checks

The checker fetches each record's main official page, removes markup and scripts, and hashes each line. If a page differs from the reviewed version, it is fetched again, and only lines that are the same in both fetches count. A real change marks the record "Source changed" with a short summary. **It never edits facts.** A person reads the page and then approves or dismisses the change on `/review`. If a fact changed, edit `src/data/scholarships.ts`.

The app stores line hashes and a short excerpt of new text, not full pages. Pages that block bots or need JavaScript are reported as unreachable. For PDFs, any change to the file counts.

## Deploy on Vercel

1. Import the repository at https://vercel.com/new and keep the defaults. `vercel-build` seeds the database and builds.
2. Optional: set `NEXT_PUBLIC_SITE_URL` to your domain, and `ADMIN_TOKEN` to a long random value to allow reviews on the live site.

Without a hosted database, the seeded SQLite file ships with the deployment. Reading works fully. Checks and reviews made on the live site are temporary, and the page says so. The hourly workflow keeps the lasting record in the repository, and each saved change triggers a new deployment.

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

## Limits

- Eligibility covers the rules in the record. Course-level rules at a host university can be stricter.
- TOEFL alternatives are shown, but only IELTS and MOI are evaluated.
- Living costs were not found on official pages for the Eiffel records, so their total is "Cannot be estimated yet" until you enter a figure.
- PDF export uses built-in fonts that cannot draw Bangla. The app blocks that export and points to Word or LaTeX.
- The claim checker finds unsupported numbers, names and claim words. It cannot judge meaning, so read every draft.
- The interface is in English. Bangla covers key terms only.

## Roadmap

More sourced programmes and faculty outside computing, TOEFL and PTE evaluation, accounts with sync, a Bangla interface, and field-level sources.

## License

MIT
