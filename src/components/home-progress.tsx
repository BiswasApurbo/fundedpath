"use client";
import Link from "next/link";
import { completeness } from "@/lib/profile";
import { useAppState } from "@/lib/store";
import { Client } from "./ui";

export function HomeProgress() {
  const s = useAppState();
  const c = completeness(s.profile);
  const m = s.settings.modules;
  const steps = [
    { href: "/profile", title: "Complete your profile", text: `${c.percent}% complete`, done: c.percent === 100, on: true },
    { href: "/eligibility", title: "See your verdicts and gaps", text: "What you qualify for and what would unlock more", done: false, on: true },
    { href: "/scholarships", title: "Shortlist scholarships", text: s.shortlist.length ? `${s.shortlist.length} shortlisted` : "Nothing shortlisted yet", done: s.shortlist.length > 0, on: true },
    { href: "/tracker", title: "Track applications", text: Object.keys(s.apps).length ? `${Object.keys(s.apps).length} tracked` : "Nothing tracked yet", done: Object.keys(s.apps).length > 0, on: true },
    { href: "/documents", title: "Collect your documents", text: s.vault.length ? `${s.vault.length} in your vault` : "Store each one once, tick every checklist", done: s.vault.length > 0, on: m.vault },
    { href: "/professors", title: "Find matching professors", text: "Scored by shared topics and recent papers", done: Object.values(s.outreach).some((o) => o.status !== "not-contacted"), on: m.professors },
    { href: "/referees", title: "Ask your referees", text: "Who agreed, what they need, when it is due", done: Object.values(s.apps).some((a) => Object.values(a.referees).some((r) => r !== "not-asked")), on: m.referees },
    { href: "/statement", title: "Write your statement", text: "Questions and your own facts, section by section", done: Object.values(s.statements).some((x) => Object.values(x.sections).some(Boolean)), on: m.statement },
    { href: "/cv", title: "Tailor your CV", text: "PDF, Word or LaTeX from your real profile", done: false, on: m.cv },
    { href: "/mail", title: "Draft your emails", text: "You review and send them yourself", done: false, on: m.mail },
    { href: "/interview", title: "Practise the interview", text: "Likely questions with your own talking points", done: Object.values(s.interviews).some((x) => x.done.length > 0), on: m.interview && Object.values(s.apps).some((a) => a.status === "interview") },
    { href: "/offers", title: "Compare your offers", text: s.offers.length ? `${s.offers.length} entered` : "Add what the letter says", done: s.offers.length > 1, on: m.offers && (s.offers.length > 0 || Object.values(s.apps).some((a) => a.status === "offer")) },
    { href: "/visa", title: "Prepare visa and departure", text: "Sourced steps for your country", done: false, on: m.visa && Object.values(s.apps).some((a) => a.status === "offer") },
  ].filter((x) => x.on);
  return (
    <section aria-label="Your path" className="panel"><h2 className="mb-3 text-xl font-semibold">Your path</h2>
      <Client><ol className="divide-y divide-line">{steps.map((x, i) => (
        <li key={x.href}><Link href={x.href} className="group flex items-center gap-4 py-3">
          <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${x.done ? "bg-mint text-ink" : "border border-line text-muted"}`} aria-hidden>{x.done ? "✓" : i + 1}</span>
          <span><span className="block font-medium group-hover:text-mint">{x.title}{x.done && <span className="sr-only"> (done)</span>}</span><span className="text-sm text-muted">{x.text}</span></span>
        </Link></li>))}</ol></Client>
    </section>
  );
}
