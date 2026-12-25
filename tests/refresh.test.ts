import { describe, expect, it } from "vitest";
import { contentHash, diffAgainst, snapshot, stable, visibleLines } from "@/lib/refresh";
import { reportLine } from "@/lib/refresh-report";

const page = (deadline: string, extra = "") => `<html><head><title>x</title></head><body><script>var t=${Math.random()}</script><h1>Call</h1><p>Deadline:   ${deadline}</p>${extra}<!-- ${Math.random()} --></body></html>`;
const snap = (h: string) => snapshot(visibleLines(h));
const base = [...snap(page("1 March 2027")).lines.keys()];

describe("change detection", () => {
  it("ignores scripts, comments, markup and spacing", () => {
    expect(visibleLines("<p class='a'>A&nbsp;&amp;  B &#8364;5</p><style>x{}</style>")).toEqual(["A & B €5"]);
    expect(diffAgainst(base, snap(page("1 March 2027").replace("<p>", "<p id=z>"))).changed).toBe(false);
  });
  it("hash changes with content and not with order", () => {
    expect(contentHash(["a", "b"])).toBe(contentHash(["b", "a"]));
    expect(contentHash(["a", "b"])).not.toBe(contentHash(["a", "c"]));
  });
  it("detects an edited fact and summarises it", () => {
    const d = diffAgainst(base, snap(page("15 March 2027")));
    expect(d).toMatchObject({ changed: true, removedCount: 1 });
    expect(d.summary).toBe("1 line added, 1 line removed. New text includes: “Deadline: 15 March 2027”");
  });
  it("detects pure removals", () => expect(diffAgainst(base, snap("<h1>Call</h1>"))).toMatchObject({ changed: true, removedCount: 1, added: [] }));
  it("ignores content that differs between two immediate fetches", () => {
    const a = snap(page("1 March 2027", "<p>Visitor 1001</p>")), b = snap(page("1 March 2027", "<p>Visitor 1002</p>"));
    expect(diffAgainst(base, a, b).changed).toBe(false);
    expect([...stable(a, b).lines.values()]).not.toContain("Visitor 1001");
  });
  it("reports truthfully", () => {
    const r = { checkedAt: "", sources: 15, flagged: 1, unreachable: 2, baselines: 0, skipped: 0 };
    expect(reportLine(r, "10:05")).toBe("Checked 10:05 · 15 sources · 1 change flagged · 2 unreachable.");
  });
});
