"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { differences } from "@/lib/adapters";
import { EDITABLE, showValue, type EditableField } from "@/lib/edits";
import { checkedDaysAgo, recheckOrder, recordCompleteness, verifyBlockers } from "@/lib/quality";
import type { Scholarship } from "@/lib/types";
import { RefreshButton } from "./refresh-button";
import { Client, Input, PageTitle, Select, VerifyChip } from "./ui";

const RESULT: Record<string, string> = { baseline: "Saved for the first time", unchanged: "No change", changed: "Changed", unreachable: "Could not be reached" };
export function ReviewView(props: { all: Scholarship[]; mode: "open" | "token" | "closed"; ephemeral: boolean }) {
  return <><PageTitle title="Sources and data quality" action={<RefreshButton label="Check all sources" />}>We compare each official page with the version we last read. A change flags the record for a person to review. Facts are never changed automatically.</PageTitle><Client><View {...props} /></Client></>;
}
function View({ all, mode, ephemeral }: { all: Scholarship[]; mode: "open" | "token" | "closed"; ephemeral: boolean }) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [msg, setMsg] = useState("");
  const flagged = all.filter((s) => s.verification === "change-flagged");
  const post: Post = async (path, body, done) => {
    const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json", "x-admin-token": token }, body: JSON.stringify(body) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (!r?.ok) { setMsg(""); return j?.error ?? "The request failed."; }
    setMsg(done); router.refresh(); return null;
  };
  const act = async (id: string, action: "approve" | "dismiss") => { const e = await post("/api/review", { id, action }, action === "approve" ? "Approved. The last-verified date is now today." : "Dismissed."); if (e) setMsg(e); };
  return <div className="space-y-6">{ephemeral && <p className="rounded-lg bg-amber-dim p-4 text-sm text-amber">This deployment has no hosted database, so checks and reviews made here are temporary. The hourly GitHub workflow keeps the lasting record.</p>}
    <section className="panel"><h2 className="text-xl font-semibold">To review ({flagged.length})</h2>
      {mode === "closed" && <p className="mt-2 text-sm text-muted">Reviewing and editing are off here. The owner can turn it on by setting ADMIN_TOKEN.</p>}
      {mode === "token" && <div className="mt-3 max-w-sm"><Input label="Admin token" type="password" autoComplete="off" value={token} onChange={setToken} /></div>}
      {flagged.length === 0 ? <p className="mt-2 text-sm text-muted">No changes are waiting for review.</p> : <ul className="mt-3 divide-y divide-line">{flagged.map((s) => <li key={s.id} className="py-4"><Link className="font-medium hover:text-mint" href={`/scholarships/${s.id}`}>{s.name}</Link><p className="mt-1 break-words text-sm text-muted">{s.source?.diffSummary}</p>
        <div className="mt-3 flex flex-wrap gap-2"><a className="btn" href={s.sourceUrl} target="_blank" rel="noreferrer">Read the official page</a>{mode !== "closed" && <><button className="btn" onClick={() => act(s.id, "approve")}>Facts still correct</button><button className="btn" onClick={() => act(s.id, "dismiss")}>Dismiss change</button></>}</div></li>)}</ul>}
      {flagged.length > 0 && mode !== "closed" && <p className="mt-3 text-sm text-muted">If a fact did change, correct it in the list below before you approve.</p>}</section>
    <Records all={all} mode={mode} post={post} />
    <p role="status" className="text-sm text-mint">{msg}</p></div>;
}
type Post = (path: string, body: object, done: string) => Promise<string | null>;
function Records({ all, mode, post }: { all: Scholarship[]; mode: "open" | "token" | "closed"; post: Post }) {
  const [now] = useState(() => new Date());
  const count = (v: Scholarship["verification"]) => all.filter((s) => s.verification === v).length;
  const mean = all.length ? Math.floor(all.reduce((n, s) => n + recordCompleteness(s).percent, 0) / all.length) : 0;
  return <section className="panel"><h2 className="text-xl font-semibold">Records to re-check first</h2><p className="mt-1 text-sm text-muted">Records with open questions first, then the oldest confirmation. Completeness counts how many of {all[0] ? recordCompleteness(all[0]).total : 0} key facts are on record, not how fresh they are.</p>
    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">{([["Verified", count("verified")], ["Unverified", count("unverified")], ["Older than 90 days", count("stale")], ["Source changed", count("change-flagged")], ["Average completeness", `${mean}%`]] as const).map(([l, v]) => <div key={l} className="rounded-lg bg-raised p-3"><dt className="text-muted">{l}</dt><dd className="text-xl font-bold">{v}</dd></div>)}</dl>
    <ol className="mt-4 divide-y divide-line">{recheckOrder(all).map((s) => { const c = recordCompleteness(s), days = checkedDaysAgo(s, now), diff = differences(s, s.source?.readings ?? []), same = (s.source?.readings.length ?? 0) - diff.length; return <li key={s.id} className="py-4 text-sm">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_13rem] sm:items-center sm:gap-4"><div className="min-w-0"><Link className="font-medium hover:text-mint" href={`/scholarships/${s.id}`}>{s.name}</Link><a className="link block truncate" href={s.sourceUrl} target="_blank" rel="noreferrer">{s.sourceUrl}</a></div><VerifyChip status={s.verification} />
        <p className="text-muted">{days === null ? "Never read directly" : `${s.verification === "unverified" ? "Only partly confirmed, read" : "Confirmed"} ${days === 0 ? "today" : `${days} ${days === 1 ? "day" : "days"} ago`}`}<span className="block">{s.source?.lastCheckedAt ? `Page: ${(RESULT[s.source.lastResult ?? ""] ?? "checked").toLowerCase()}, ${new Date(s.source.lastCheckedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}` : "Page not checked yet"}{s.source?.lastError && ` (${s.source.lastError})`}</span></p></div>
      <p className="mt-2"><strong>{c.known} of {c.total}</strong> key facts ({c.percent}%){same > 0 && `. ${same} read automatically on the page and still the same`}</p>
      {diff.map((r) => <p key={r.field} className="mt-2 rounded-lg bg-amber-dim p-3 text-amber">{EDITABLE[r.field].label}: the page says {showValue(r.value)}, our record says {showValue((s as unknown as Record<string, unknown>)[r.field])}. Page text: “{r.quote}”</p>)}
      <details className="mt-2"><summary className="text-muted hover:text-text">{mode === "closed" ? "Missing facts" : "Missing facts and editing"}</summary><p className="mt-2 text-muted">{c.missing.length ? `Not verified: ${c.missing.join(", ")}.` : "No key fact is missing."}</p>{mode !== "closed" && <Editor s={s} post={post} first={diff[0]?.field} />}</details></li>; })}</ol>
    <p className="mt-4 text-sm text-muted"><a className="link" href="/api/records">All corrections with their sources (JSON)</a></p></section>;
}
function Editor({ s, post, first }: { s: Scholarship; post: Post; first?: EditableField }) {
  const record = s as unknown as Record<string, unknown>, raw = (f: EditableField) => (record[f] === null ? "" : showValue(record[f]));
  const [field, setField] = useState<EditableField>(first ?? "deadlineDate"), [value, setValue] = useState(() => raw(first ?? "deadlineDate"));
  const [url, setUrl] = useState(s.sourceUrl), [error, setError] = useState("");
  const spec = EDITABLE[field], options = spec.kind === "choice" ? spec.options : spec.kind === "boolean" ? ["yes", "no"] : null;
  const run = async (body: object, done: string) => setError((await post("/api/records", { id: s.id, ...body }, done)) ?? "");
  const blocked = verifyBlockers(s);
  return <form className="mt-3 grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void run({ action: "edit", field, value, sourceUrl: url }, `${spec.label} saved with its source.`); }}>
    <Select label="Fact" value={field} onChange={(v) => { const f = v as EditableField; setField(f); setValue(raw(f)); setError(""); }} options={(Object.keys(EDITABLE) as EditableField[]).map((k) => [k, EDITABLE[k].label])} />
    {options ? <Select label="New value" value={value} onChange={setValue} options={[["", "Not verified"], ...options.map((o): [string, string] => [o, o])]} /> : <Input label="New value" value={value} type={spec.kind === "date" ? "date" : "text"} inputMode={spec.kind === "number" ? "decimal" : undefined} hint="Leave empty for “Not verified”." onChange={setValue} />}
    <div className="sm:col-span-2"><Input label="Official page where you read it" type="url" required value={url} onChange={setUrl} /></div>
    <div className="flex flex-wrap gap-2 sm:col-span-2"><button className="btn btn-primary" disabled={value === raw(field)}>Save this fact</button><button type="button" className="btn" disabled={blocked.length > 0 || s.verification === "change-flagged"} onClick={() => { if (confirm(`Did you read every fact of “${s.name}” on the official page today?`)) void run({ action: "confirm" }, "The whole record is stamped as verified today."); }}>I re-read every fact today</button></div>
    {blocked.length > 0 && <p className="text-xs text-muted sm:col-span-2">It cannot be called verified while these are unknown: {blocked.join(", ")}.</p>}
    <p role="alert" className="text-sm text-coral sm:col-span-2">{error}</p></form>;
}
