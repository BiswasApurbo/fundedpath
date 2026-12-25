/** npm run refresh [-- --write-state]   Checks every official source once. */
import "dotenv/config";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { exportRefreshState, runRefresh } from "../src/lib/checker";
import { db } from "../src/lib/db";
import { reportLine } from "../src/lib/refresh-report";
import { STATE_FILE, type RefreshState } from "../src/lib/refresh-state";

/** What is worth a commit: page content and review status, not check times or a site being down for an hour. */
const material = (s: RefreshState) => JSON.stringify(Object.entries(s).map(([id, r]) => [id, r.hash, r.pendingHash, r.diffSummary, r.flaggedAt, r.approvedAt, (r.readings ?? []).map((x) => [x.field, x.value])]));

async function main() {
  const report = await runRefresh(undefined, { cooldown: false });
  const line = reportLine(report, `${report.checkedAt.slice(11, 16)} UTC`);
  console.log(line);
  const rows = await db().scholarship.findMany({ where: { isDemo: false }, include: { source: true }, orderBy: { id: "asc" } });
  const detail = rows.map((r) => `- ${r.id}: ${r.source?.lastResult ?? "not checked"}${r.source?.lastError ? ` (${r.source.lastError})` : ""}`).join("\n");
  console.log(detail);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n\n${detail}\n`);
  if (process.argv.includes("--write-state")) {
    const next = await exportRefreshState();
    const old: RefreshState = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, "utf8")) : {};
    if (material(old) !== material(next)) { mkdirSync("data", { recursive: true }); writeFileSync(STATE_FILE, `${JSON.stringify(next)}\n`); console.log(`Updated ${STATE_FILE}`); }
    else console.log("No material change, state file left as it was.");
  }
  await db().$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
