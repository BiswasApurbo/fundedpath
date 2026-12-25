/** npm run bench   Time of the pure engines over the whole seed set. */
import { DEMO_SCHOLARSHIPS } from "../src/data/demo";
import { SCHOLARSHIPS } from "../src/data/scholarships";
import { classify, evaluate, gapAnalysis, matchScore } from "../src/lib/eligibility";
import { demoProfile } from "../src/lib/profile";
import { makeScholarship } from "../src/lib/scholarship-defaults";
const list = [...SCHOLARSHIPS, ...DEMO_SCHOLARSHIPS].map(makeScholarship), p = demoProfile(), now = new Date("2026-12-25T00:00:00Z");
function time(name: string, fn: () => void) {
  for (let i = 0; i < 50; i++) fn();
  const t: number[] = [];
  for (let i = 0; i < 200; i++) { const s = performance.now(); fn(); t.push(performance.now() - s); }
  t.sort((a, b) => a - b);
  console.log(`${name}: median ${t[100].toFixed(2)} ms, p95 ${t[190].toFixed(2)} ms`);
}
time(`evaluate + match + classify, ${list.length} records`, () => list.forEach((s) => { const e = evaluate(p, s, now); matchScore(p, s, e); classify(p, s, e); }));
time(`gap analysis, ${list.length} records`, () => { gapAnalysis(p, list, now); });
