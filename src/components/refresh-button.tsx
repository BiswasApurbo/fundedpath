"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { reportLine, type RefreshReport } from "@/lib/refresh-report";

export function RefreshButton({ id, label }: { id?: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const run = async () => {
    setBusy(true); setMsg("Checking official pages…");
    try {
      const r = await fetch("/api/refresh", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(id ? { id } : {}) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      const report = j as RefreshReport;
      setMsg(reportLine(report, new Date(report.checkedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })));
      router.refresh();
    } catch (e) { setMsg(`The check failed. ${e instanceof Error ? e.message : ""}`); }
    setBusy(false);
  };
  return <div><button className="btn" disabled={busy} onClick={run}>{busy ? "Checking…" : label}</button><p role="status" className="mt-2 text-sm text-muted">{msg}</p></div>;
}
