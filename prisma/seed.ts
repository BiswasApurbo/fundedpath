import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";
import { DEMO_PROFESSORS, DEMO_SCHOLARSHIPS } from "../src/data/demo";
import { PROFESSORS } from "../src/data/professors";
import { SCHOLARSHIPS, SEED_DATE } from "../src/data/scholarships";
import { Prisma } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";
import { allEdits } from "../src/lib/edit-store";
import { applyEdits, editSummary } from "../src/lib/edits";
import { makeScholarship } from "../src/lib/scholarship-defaults";
import { STATE_FILE, type RefreshState } from "../src/lib/refresh-state";

// Vercel sets VERCEL during the build too, and there db() would open a temporary copy.
// The seed must fill the file that ships with the deployment.
process.env.DATABASE_URL ??= "file:./prisma/dev.db";

async function main() {
  const prisma = db();
  const edits = await allEdits();
  await prisma.scholarship.deleteMany();
  await prisma.professor.deleteMany();
  const state: RefreshState = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, "utf8")) : {};
  const orNull = (v: unknown) => (v === null ? Prisma.DbNull : (v as Prisma.InputJsonValue));

  for (const input of [...SCHOLARSHIPS, ...DEMO_SCHOLARSHIPS]) {
    const { history, admitted, source, ...facts } = applyEdits(makeScholarship(input), edits);
    void history; void source;
    const saved = state[facts.id];
    await prisma.scholarship.create({
      data: {
        ...facts,
        citizenships: orNull(facts.citizenships),
        requiredBackground: orNull(facts.requiredBackground),
        verification: saved?.flaggedAt ? "change-flagged" : facts.verification,
        lastVerified: [saved?.approvedAt, facts.lastVerified].filter(Boolean).sort().at(-1) ?? null,
        admitted: { create: admitted },
        history: {
          create: [
            { at: SEED_DATE, kind: "created", summary: facts.isDemo ? "Demo record created." : "Record created from the official source." },
            ...[...(saved?.history ?? []), ...edits.filter((e) => e.scholarshipId === facts.id && e.field !== "verification").map((e) => ({ at: e.at, kind: "edited", summary: editSummary(e) }))].sort((a, b) => a.at.localeCompare(b.at)),
          ],
        },
        source: saved && {
          create: {
            hash: saved.hash, lineHashes: saved.lineHashes, pendingHash: saved.pendingHash,
            pendingLines: orNull(saved.pendingLines), diffSummary: saved.diffSummary,
            lastCheckedAt: saved.lastCheckedAt, lastResult: saved.lastResult, lastError: saved.lastError, readings: (saved.readings ?? []) as unknown as Prisma.InputJsonValue,
          },
        },
      },
    });
  }
  for (const p of [...PROFESSORS, ...DEMO_PROFESSORS])
    await prisma.professor.create({ data: { ...p, papers: p.papers as unknown as Prisma.InputJsonValue } });

  const verified = SCHOLARSHIPS.filter((s) => s.verification === "verified").length;
  console.log(`Seeded ${SCHOLARSHIPS.length} sourced scholarships (${verified} verified, ${SCHOLARSHIPS.length - verified} unverified), ` +
    `${DEMO_SCHOLARSHIPS.length} demo scholarships, ${PROFESSORS.length} professors, ${DEMO_PROFESSORS.length} demo professors.`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
