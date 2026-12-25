import type { Reading } from "./adapters";
import type { ChangeEntry } from "./types";

/** Checker state kept in the repository so the hourly workflow works without a hosted database. Holds hashes, never page text. */
export const STATE_FILE = "data/refresh-state.json";
export interface RecordState {
  hash: string | null; lineHashes: string[]; pendingHash: string | null; pendingLines: string[] | null;
  diffSummary: string | null; lastCheckedAt: string | null; lastResult: string | null; lastError: string | null;
  flaggedAt: string | null; approvedAt: string | null; history: ChangeEntry[]; readings?: Reading[];
}
export type RefreshState = Record<string, RecordState>;
