"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Scholarship } from "@/lib/types";
import { RefreshButton } from "./refresh-button";
import { Client, Input, PageTitle, VerifyChip } from "./ui";

const RESULT: Record<string, string> = { baseline: "Saved for the first time", unchanged: "No change", changed: "Changed", unreachable: "Could not be reached" };
export function ReviewView(props: { all: Scholarship[]; mode: "open" | "token" | "closed"; ephemeral: boolean }) {
  return <><PageTitle title="Sources and changes" action={<RefreshButton label="Check all sources" />}>We compare each official page with the version we last read. A change flags the record for a person to review. Facts are never changed automatically.</PageTitle><Client><View {...props} /></Client></>;
}
function View({ all, mode, ephemeral }: { all: Scholarship[]; mode: "open" | "token" | "closed"; ephemeral: boolean }) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [msg, setMsg] = useState("");
  const flagged = all.filter((s) => s.verification === "change-flagged");
  const act = async (id: string, action: "approve" | "dismiss") => {
    const r = await fetch("/api/review", { method: "POST", headers: { "content-type": "application/json", "x-admin-token": token }, body: JSON.stringify({ id, action }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    setMsg(r?.ok ? (action === "approve" ? "Approved. The last-verified date is now today." : "Dismissed.") : j?.error ?? "The request failed.");
    if (r?.ok) router.refresh();
  };
  return <div className="space-y-6">{ephemeral && <p className="rounded-lg bg-amber-dim p-4 text-sm text-amber">This deployment has no hosted database, so checks and reviews made here are temporary. The hourly GitHub workflow keeps the lasting record.</p>}
    <section className="panel"><h2 className="text-xl font-semibold">To review ({flagged.length})</h2>
      {mode === "closed" && <p className="mt-2 text-sm text-muted">Reviewing is off here. The owner can turn it on by setting ADMIN_TOKEN.</p>}
      {mode === "token" && flagged.length > 0 && <div className="mt-3 max-w-sm"><Input label="Admin token" type="password" autoComplete="off" value={token} onChange={setToken} /></div>}
      {flagged.length === 0 ? <p className="mt-2 text-sm text-muted">No changes are waiting for review.</p> : <ul className="mt-3 divide-y divide-line">{flagged.map((s) => <li key={s.id} className="py-4"><Link className="font-medium hover:text-mint" href={`/scholarships/${s.id}`}>{s.name}</Link><p className="mt-1 break-words text-sm text-muted">{s.source?.diffSummary}</p>
        <div className="mt-3 flex flex-wrap gap-2"><a className="btn" href={s.sourceUrl} target="_blank" rel="noreferrer">Read the official page</a>{mode !== "closed" && <><button className="btn" onClick={() => act(s.id, "approve")}>Facts still correct</button><button className="btn" onClick={() => act(s.id, "dismiss")}>Dismiss change</button></>}</div></li>)}</ul>}<p role="status" className="mt-2 text-sm text-mint">{msg}</p>
      <p className="mt-3 text-sm text-muted">If a fact did change, edit src/data/scholarships.ts and seed again before approving.</p></section>
    <section className="panel"><h2 className="mb-3 text-xl font-semibold">All sources ({all.length})</h2><ul className="divide-y divide-line">{all.map((s) => <li key={s.id} className="grid gap-2 py-3 text-sm sm:grid-cols-[1fr_auto_15rem] sm:items-center sm:gap-4"><div className="min-w-0"><Link className="font-medium hover:text-mint" href={`/scholarships/${s.id}`}>{s.name}</Link><a className="link block truncate" href={s.sourceUrl} target="_blank" rel="noreferrer">{s.sourceUrl}</a></div><VerifyChip status={s.verification} /><p className="text-muted">Verified: {s.lastVerified ?? "never directly"}<span className="block">{s.source?.lastCheckedAt ? `${RESULT[s.source.lastResult ?? ""] ?? ""}, ${new Date(s.source.lastCheckedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}` : "Not checked yet"}{s.source?.lastError && ` (${s.source.lastError})`}</span></p></li>)}</ul></section></div>;
}
