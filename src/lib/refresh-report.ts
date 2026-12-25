export interface RefreshReport { checkedAt: string; sources: number; flagged: number; unreachable: number; baselines: number; skipped: number }
export function reportLine(r: RefreshReport, time: string): string {
  const extra = [r.baselines && `${r.baselines} saved for the first time`, r.skipped && `${r.skipped} skipped (checked in the last 10 minutes)`].filter(Boolean);
  return [`Checked ${time}`, `${r.sources} ${r.sources === 1 ? "source" : "sources"}`, `${r.flagged} ${r.flagged === 1 ? "change" : "changes"} flagged`, `${r.unreachable} unreachable`, ...extra].join(" · ") + ".";
}
