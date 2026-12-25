import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { SCHOLARSHIPS } from "@/data/scholarships";
import type { Prisma } from "@/generated/prisma/client";
import { Prisma as P } from "@/generated/prisma/client";
import { db } from "./db";
import { EDITS_FILE, editSummary, mergeEdits, type EditableField, type EditValue, type FieldEdit } from "./edits";
import { verifyBlockers } from "./quality";
import type { Scholarship } from "./types";

export const fileEdits = (): FieldEdit[] => (existsSync(EDITS_FILE) ? (JSON.parse(readFileSync(EDITS_FILE, "utf8")) as FieldEdit[]) : []);
export const databaseEdits = async (): Promise<FieldEdit[]> => (await db().fieldEdit.findMany()) as unknown as FieldEdit[];
export const allEdits = async () => mergeEdits(fileEdits(), await databaseEdits());

async function save(id: string, edits: FieldEdit[]) {
  const prisma = db();
  await prisma.$transaction([
    prisma.scholarship.update({ where: { id }, data: { ...Object.fromEntries(edits.map((e) => [e.field, e.value])), history: { create: edits.filter((e) => e.field !== "verification").map((e) => ({ at: e.at, kind: "edited", summary: editSummary(e) })) } } }),
    ...edits.map((e) => { const data = { ...e, value: json(e.value), previous: json(e.previous) }; return prisma.fieldEdit.upsert({ where: { scholarshipId_field: { scholarshipId: id, field: e.field } }, create: data, update: data }); }),
  ]);
  // The file makes the correction part of the repository. A hosted copy cannot write it, so the database keeps it there.
  if (!process.env.VERCEL) { mkdirSync("data", { recursive: true }); writeFileSync(EDITS_FILE, `${JSON.stringify(await allEdits(), null, 2)}\n`); }
}
const json = (v: EditValue): Prisma.InputJsonValue | typeof P.JsonNull => (v === null ? P.JsonNull : v);

export async function editFact(id: string, field: EditableField, value: EditValue, sourceUrl: string): Promise<string | null> {
  const s = await db().scholarship.findUnique({ where: { id } });
  if (!s || s.isDemo) return "This record cannot be edited.";
  const previous = s[field] as EditValue;
  if (previous === value) return "That is already the value on record.";
  await save(id, [{ scholarshipId: id, field, value, previous, sourceUrl, at: new Date().toISOString() }]);
  return null;
}
/** Stamps the whole record as re-read today. Refused while a change is open or a key fact is missing. */
export async function confirmRecord(id: string): Promise<string | null> {
  const s = await db().scholarship.findUnique({ where: { id } });
  if (!s || s.isDemo) return "This record cannot be verified.";
  if (s.verification === "change-flagged") return "Review the source change first.";
  const missing = verifyBlockers(s as unknown as Scholarship);
  if (missing.length) return `It cannot be called verified while these are unknown: ${missing.join(", ")}.`;
  const at = new Date().toISOString(), base = { scholarshipId: id, sourceUrl: s.sourceUrl, at };
  await save(id, [{ ...base, field: "verification", value: "verified", previous: s.verification }, { ...base, field: "lastVerified", value: at.slice(0, 10), previous: s.lastVerified }]);
  return null;
}
/** The status a record returns to when a flagged change is settled. */
export async function baseStatus(id: string): Promise<string> {
  const e = (await allEdits()).find((x) => x.scholarshipId === id && x.field === "verification");
  return typeof e?.value === "string" ? e.value : SCHOLARSHIPS.find((s) => s.id === id)?.verification ?? "unverified";
}
