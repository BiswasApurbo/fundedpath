import { createHash } from "node:crypto";

export const sha256 = (s: string | Uint8Array) => createHash("sha256").update(s).digest("hex");
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", euro: "€", pound: "£" };

/** Visible text lines of a page. Scripts, styles, markup and spacing do not count as changes. */
export function visibleLines(html: string): string[] {
  const text = html
    .replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<[^>]+>/g, "\n")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] !== "#") return ENTITIES[e.toLowerCase()] ?? " ";
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
    });
  return [...new Set(text.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter((l) => l.length > 2))];
}
export interface Snapshot { lines: Map<string, string> } // hash -> text
export const snapshot = (lines: string[]): Snapshot => ({ lines: new Map(lines.map((l) => [sha256(l).slice(0, 16), l])) });
/** Order-independent fingerprint of a set of line hashes. */
export const contentHash = (hashes: Iterable<string>) => sha256([...hashes].sort().join("\n"));
/** Lines present in both fetches. Anything that differs between two immediate fetches is noise, not a change. */
export const stable = (a: Snapshot, b: Snapshot): Snapshot => ({ lines: new Map([...a.lines].filter(([h]) => b.lines.has(h))) });

export interface Diff { changed: boolean; added: string[]; removedCount: number; summary: string }
export function diffAgainst(baseline: string[], first: Snapshot, second: Snapshot = first): Diff {
  const old = new Set(baseline);
  const added = [...stable(first, second).lines].filter(([h]) => !old.has(h)).map(([, t]) => t);
  const removedCount = baseline.filter((h) => !first.lines.has(h) && !second.lines.has(h)).length;
  // Lines about dates, money and requirements are shown first.
  const weight = (t: string) => (/deadline|IELTS|TOEFL|stipend|tuition|eligib|age|€|£|\$|\d{4}/i.test(t) ? 0 : 1);
  const top = [...added].sort((a, b) => weight(a) - weight(b)).slice(0, 4).map((t) => `“${t.length > 120 ? `${t.slice(0, 117)}…` : t}”`);
  const n = (k: number, w: string) => `${k} ${k === 1 ? "line" : "lines"} ${w}`;
  return { changed: added.length > 0 || removedCount > 0, added, removedCount, summary: `${n(added.length, "added")}, ${n(removedCount, "removed")}.${top.length ? ` New text includes: ${top.join("; ")}` : ""}` };
}
