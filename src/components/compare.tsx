"use client";
import Link from "next/link";
import { useState } from "react";
import { countdown, formatDate } from "@/lib/deadline";
import { ieltsRequirement, verdictText } from "@/lib/eligibility";
import { useMoney } from "@/lib/rates";
import { toggleCompare, useAppState } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { useEvaluated } from "@/lib/use-evaluated";
import { Chip, Client, Empty, PageTitle, Select } from "./ui";

const NV = "Not verified";
const word = (v: string | null) => (v === null ? NV : { yes: "Yes", no: "No", partial: "Partial", conditional: "In some cases" }[v] ?? v);
export function Compare({ all }: { all: Scholarship[] }) { return <><PageTitle title="Compare">Up to three side by side. Rows that differ are marked.</PageTitle><Client><Table all={all} /></Client></>; }

function Table({ all }: { all: Scholarship[] }) {
  const { compare, profile } = useAppState();
  const evaluated = useEvaluated(all);
  const money = useMoney();
  const [now] = useState(() => new Date());
  const cols = compare.flatMap((id) => evaluated.find((r) => r.s.id === id) ?? []);
  const rest = evaluated.filter((r) => !compare.includes(r.s.id));
  const picker = compare.length < 3 && <div className="mb-5 max-w-md"><Select label="Add a scholarship" value="" onChange={(v) => v && toggleCompare(v)} options={[["", "Choose one"], ...rest.map((r): [string, string] => [r.s.id, r.s.name])]} /></div>;
  if (!cols.length) return <>{picker}<Empty title="Nothing to compare yet">Choose a scholarship above, or press “Compare” on a scholarship card.</Empty></>;
  const line = (r: (typeof cols)[number], label: string) => { const l = r.funding.lines.find((x) => x.label === label)!; return { covered: "Covered", partial: "Partial", "not-covered": "Not covered", unknown: NV }[l.state]; };
  const groups: [string, [string, string[]][]][] = [
    ["You", [["Verdict", cols.map((r) => (profile.domain ? `${verdictText(r.elig.verdict)}: ${r.elig.summary}` : "Set up your profile"))], ["Match score", cols.map((r) => `${r.match.score}/100`)], ["Strategy", cols.map((r) => r.tier.tier)]]],
    ["Funding", [["Verdict", cols.map((r) => (r.funding.verdict === "Not verified" ? NV : r.funding.verdict))], ["Tuition", cols.map((r) => (r.s.tuitionCoverage === null ? NV : `${r.s.tuitionCoverage}%`))],
      ["Stipend", cols.map(({ s }) => (s.stipendAmount !== null && s.stipendCurrency ? `${money(s.stipendAmount, s.stipendCurrency)} per ${s.stipendPeriod}` : s.stipendProvided === null ? NV : s.stipendProvided ? "Yes, amount not verified" : "None"))],
      ...["Housing", "Travel", "Visa / health insurance", "Spouse / dependents", "Research funds"].map((l): [string, string[]] => [l, cols.map((r) => line(r, l))])]],
    ["English proof", [["IELTS", cols.map(({ s }) => (s.noRequirement.includes("english") ? "No test required" : ieltsRequirement(s).text || NV))], ["MOI accepted", cols.map(({ s }) => word(s.moiAccepted))], ["Score after deadline", cols.map(({ s }) => word(s.scoreAfterDeadline))]]],
    ["Applying", [["Deadline", cols.map(({ s }) => (s.deadlineDate ? `${formatDate(s.deadlineDate)}, ${countdown(s, now).label.toLowerCase()}` : NV))], ["Application fee", cols.map(({ s }) => (s.feeType === null ? NV : s.feeType === "free" ? "Free" : `${s.feeAmount !== null && s.feeCurrency ? money(s.feeAmount, s.feeCurrency) : "Paid"}${s.feeType === "waivable" ? ", waiver possible" : ""}`))],
      ["CGPA minimum", cols.map(({ s }) => (s.noRequirement.includes("cgpa") ? "No fixed minimum" : s.cgpaMin === null ? NV : `${s.cgpaMin} / ${s.cgpaScale}`))], ["Supervisor first", cols.map(({ s }) => (s.supervisorRequired === null ? NV : s.supervisorRequired ? "Required" : "Not required"))], ["Referees", cols.map(({ s }) => (s.refereesNeeded === null ? NV : String(s.refereesNeeded)))]]],
  ];
  return <>{picker}<div className="relative overflow-x-auto rounded-xl border border-line" tabIndex={0} role="region" aria-label="Comparison table"><table className="w-full min-w-2xl table-fixed bg-panel text-sm"><thead><tr><th className="w-40 p-3 text-left text-muted">Compared</th>{cols.map((r) => <th key={r.s.id} scope="col" className="p-3 text-left align-top"><Link className="hover:text-mint" href={`/scholarships/${r.s.id}`}>{r.s.name}</Link><button className="mt-2 block py-1 text-xs font-normal text-muted underline" onClick={() => toggleCompare(r.s.id)}>Remove<span className="sr-only"> {r.s.name}</span></button></th>)}</tr></thead>
    {groups.map(([g, rows]) => <tbody key={g}><tr><th colSpan={cols.length + 1} scope="colgroup" className="bg-raised px-3 py-2 text-left font-semibold">{g}</th></tr>{rows.map(([label, vals]) => { const known = vals.filter((v) => v !== NV); const diff = new Set(known).size > 1; return <tr key={label} className="border-t border-line align-top"><th scope="row" className="p-3 text-left font-medium">{label}{diff && <span className="mt-1 block"><Chip tone="amber">Differs</Chip></span>}</th>{vals.map((v, i) => <td key={i} className={`p-3 ${v === NV ? "text-muted italic" : diff ? "text-amber" : ""}`}>{v}</td>)}</tr>; })}</tbody>)}</table></div></>;
}
