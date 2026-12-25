import { Prisma } from "@/generated/prisma/client";
import { readPage, type Reading } from "./adapters";
import { db } from "./db";
import { baseStatus } from "./edit-store";
import { contentHash, diffAgainst, sha256, snapshot, stable, visibleLines, type Snapshot } from "./refresh";
import type { RefreshReport } from "./refresh-report";
import type { RefreshState } from "./refresh-state";

const COOLDOWN = 10 * 60_000, TIMEOUT = 12_000, MAX_BYTES = 8_000_000;

async function fetchSnapshot(url: string): Promise<Snapshot> {
  const r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT), redirect: "follow", cache: "no-store", headers: { "user-agent": "Mozilla/5.0 (compatible; FundedPath-source-checker/1.0)", accept: "text/html,application/pdf;q=0.9,*/*;q=0.5" } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const body = new Uint8Array(await r.arrayBuffer());
  if (body.length > MAX_BYTES) throw new Error("Page is too large");
  if (new TextDecoder().decode(body.slice(0, 5)) === "%PDF-") return snapshot([`PDF document ${sha256(body).slice(0, 12)}`]);
  const lines = visibleLines(new TextDecoder().decode(body));
  // An almost empty page is a bot wall or a script-only shell, so nothing can be concluded from it.
  if (lines.join("").length < 200) throw new Error("The page returned no readable text");
  return snapshot(lines);
}
const describe = (e: unknown) => (e instanceof Error ? (e.name === "TimeoutError" ? "Timed out" : e.message === "fetch failed" ? "Connection failed" : e.message) : "Unknown error").slice(0, 160);

/** Checks sources and flags changes. It never edits a scholarship's facts. */
export async function runRefresh(id?: string, { cooldown = true } = {}): Promise<RefreshReport> {
  const prisma = db();
  const rows = await prisma.scholarship.findMany({ where: { isDemo: false, ...(id ? { id } : {}) }, include: { source: true } });
  const report: RefreshReport = { checkedAt: new Date().toISOString(), sources: 0, flagged: 0, unreachable: 0, baselines: 0, skipped: 0 };
  const byUrl = new Map<string, typeof rows>();
  for (const r of rows) byUrl.set(r.sourceUrl, [...(byUrl.get(r.sourceUrl) ?? []), r]);

  const check = async ([url, group]: [string, typeof rows]) => {
    const last = group[0].source?.lastCheckedAt;
    if (cooldown && last && Date.now() - Date.parse(last) < COOLDOWN) { report.skipped++; return; }
    report.sources++;
    const at = new Date().toISOString();
    let first: Snapshot, second: Snapshot | null = null;
    try {
      first = await fetchSnapshot(url);
      const settled = group.every((s) => s.source?.hash && !diffAgainst(s.source.lineHashes as string[], first).changed);
      if (!settled) second = await fetchSnapshot(url);
    } catch (e) {
      report.unreachable++;
      const data = { lastCheckedAt: at, lastResult: "unreachable", lastError: describe(e) };
      for (const s of group) await prisma.sourceState.upsert({ where: { scholarshipId: s.id }, create: { scholarshipId: s.id, lineHashes: [], ...data }, update: data });
      return;
    }
    let changed = false, baseline = false;
    for (const s of group) {
      const common = { lastCheckedAt: at, lastError: null, readings: readPage(s.id, [...first.lines.values()]) as unknown as Prisma.InputJsonValue };
      const steady = second ? stable(first, second) : first;
      const hashes = [...steady.lines.keys()];
      if (!s.source?.hash) {
        baseline = true;
        const data = { ...common, hash: contentHash(hashes), lineHashes: hashes, lastResult: "baseline" };
        await prisma.sourceState.upsert({ where: { scholarshipId: s.id }, create: { scholarshipId: s.id, ...data }, update: data });
        continue;
      }
      const diff = diffAgainst(s.source.lineHashes as string[], first, second ?? first);
      const pending = contentHash(hashes);
      if (!diff.changed) {
        await prisma.sourceState.update({ where: { scholarshipId: s.id }, data: { ...common, lastResult: "unchanged", pendingHash: null, pendingLines: Prisma.DbNull, diffSummary: null } });
        if (s.verification === "change-flagged") {
          await prisma.scholarship.update({ where: { id: s.id }, data: { verification: await baseStatus(s.id), history: { create: { at, kind: "dismissed", summary: "The page returned to the version we last reviewed." } } } });
        }
        continue;
      }
      changed = true;
      const isNew = s.source.diffSummary !== diff.summary;
      await prisma.sourceState.update({ where: { scholarshipId: s.id }, data: { ...common, lastResult: "changed", pendingHash: pending, pendingLines: hashes, diffSummary: diff.summary } });
      await prisma.scholarship.update({ where: { id: s.id }, data: { verification: "change-flagged", ...(isNew ? { history: { create: { at, kind: "flagged", summary: `Source changed: ${diff.summary}` } } } : {}) } });
    }
    if (changed) report.flagged++;
    if (baseline) report.baselines++;
  };
  const queue = [...byUrl];
  await Promise.all(Array.from({ length: 5 }, async () => { for (let j = queue.shift(); j; j = queue.shift()) await check(j); }));
  return report;
}

/** approve: a person re-read the page and our facts still hold. dismiss: the change was irrelevant. Neither edits facts. */
export async function reviewChange(id: string, action: "approve" | "dismiss"): Promise<boolean> {
  const prisma = db();
  const s = await prisma.scholarship.findUnique({ where: { id }, include: { source: true } });
  if (!s?.source || s.verification !== "change-flagged" || !s.source.pendingHash) return false;
  const at = new Date().toISOString(), status = await baseStatus(id);
  await prisma.$transaction([
    prisma.sourceState.update({ where: { scholarshipId: id }, data: { hash: s.source.pendingHash, lineHashes: s.source.pendingLines as string[], pendingHash: null, pendingLines: Prisma.DbNull, diffSummary: null, lastResult: "unchanged" } }),
    prisma.scholarship.update({ where: { id }, data: { verification: status, ...(action === "approve" ? { lastVerified: at.slice(0, 10) } : {}),
      history: { create: { at, kind: action === "approve" ? "approved" : "dismissed", summary: action === "approve" ? "Reviewed against the changed page; facts confirmed." : "Change dismissed as not relevant." } } } }),
  ]);
  return true;
}

export async function exportRefreshState(): Promise<RefreshState> {
  const rows = await db().scholarship.findMany({ where: { isDemo: false, source: { isNot: null } }, include: { source: true, history: { orderBy: { id: "asc" } } }, orderBy: { id: "asc" } });
  return Object.fromEntries(rows.map((r) => {
    const src = r.source!;
    const history = r.history.filter((h) => h.kind !== "created" && h.kind !== "edited").map(({ at, kind, summary }) => ({ at, kind, summary }));
    const last = (kind: string) => [...history].reverse().find((h) => h.kind === kind)?.at ?? null;
    return [r.id, { hash: src.hash, lineHashes: src.lineHashes as string[], pendingHash: src.pendingHash, pendingLines: src.pendingLines as string[] | null, diffSummary: src.diffSummary, lastCheckedAt: src.lastCheckedAt, lastResult: src.lastResult, lastError: src.lastError,
      flaggedAt: r.verification === "change-flagged" ? last("flagged") : null, approvedAt: last("approved")?.slice(0, 10) ?? null, history, readings: (src.readings ?? []) as unknown as Reading[] }];
  }));
}
