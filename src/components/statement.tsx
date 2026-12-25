"use client";
import Link from "next/link";
import { useState } from "react";
import { wordCount } from "@/lib/mail";
import { checkStatement, joinSections, outline, wordTarget } from "@/lib/statement";
import { update, useAppState, type AppState } from "@/lib/store";
import type { Professor, Scholarship } from "@/lib/types";
import { Area, Client, ModuleGate, NumberInput, PageTitle, Select } from "./ui";

type Work = AppState["statements"][string];
const EMPTY: Work = { sections: {}, target: null, versions: [] };
type Props = { all: Scholarship[]; profs: Professor[]; initial: string };
export function Statement(props: Props) { return <><PageTitle title="Statement of purpose">Questions and your own facts, section by section. You write every sentence.</PageTitle><Client><ModuleGate module="statement"><Builder {...props} /></ModuleGate></Client></>; }

function Builder({ all, profs, initial }: Props) {
  const st = useAppState();
  const [now] = useState(() => new Date());
  const list = all.filter((s) => st.settings.showDemo || !s.isDemo);
  const [id, setId] = useState(list.some((s) => s.id === initial) ? initial : "");
  const [msg, setMsg] = useState("");
  const s = list.find((x) => x.id === id) ?? null, key = id || "general";
  const w = st.statements[key] ?? EMPTY, official = wordTarget(s), target = w.target ?? official?.words ?? null;
  const parts = outline(st.profile, s, profs, target, now);
  const check = checkStatement(w.sections, st.profile, s, profs, target, w.target === null ? official?.kind : "about");
  const set = (patch: Partial<Work>) => update((x) => ({ ...x, statements: { ...x.statements, [key]: { ...(x.statements[key] ?? EMPTY), ...patch } } }));
  const text = joinSections(w.sections);
  const snapshot = () => { set({ versions: [{ at: new Date().toISOString(), label: `${check.words} words`, sections: w.sections }, ...w.versions].slice(0, 10) }); setMsg("Version saved."); };
  const restore = (v: Work["versions"][number]) => { const keep = text && JSON.stringify(v.sections) !== JSON.stringify(w.sections) ? [{ at: new Date().toISOString(), label: `${check.words} words, before restoring`, sections: w.sections }] : []; set({ sections: v.sections, versions: [...keep, ...w.versions].slice(0, 10) }); setMsg("Version restored. The text you had is saved as a version."); };
  const others = Object.entries(st.statements).filter(([k, v]) => k !== key && joinSections(v.sections));
  const download = () => { const url = URL.createObjectURL(new Blob([text], { type: "text/plain" })); const a = document.createElement("a"); a.href = url; a.download = `statement-${key}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  return <div className="grid gap-6 lg:grid-cols-[1fr_20rem]"><div className="min-w-0 space-y-5">
    {parts.map((x) => { const n = wordCount(w.sections[x.key] ?? ""); return <section key={x.key} className="panel"><div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-lg font-semibold">{x.label}</h2><span className="text-sm text-muted">{n} words{x.words ? `, aim for about ${x.words}` : ""}</span></div>
      <div className="mt-2 grid gap-4 text-sm sm:grid-cols-2"><div><h3 className="font-medium">Answer these</h3><ul className="mt-1 list-disc space-y-1 pl-5 text-muted">{x.questions.map((q) => <li key={q}>{q}</li>)}</ul></div>{x.facts.length > 0 && <div><h3 className="font-medium">{x.key === "why" ? "From the record" : "From your profile"}</h3><ul className="mt-1 list-disc space-y-1 pl-5 text-muted">{x.facts.map((f) => <li key={f}>{f}</li>)}</ul></div>}</div>
      <div className="mt-4"><Area label={`Your text: ${x.label.toLowerCase()}`} rows={5} value={w.sections[x.key] ?? ""} onChange={(v) => set({ sections: { ...w.sections, [x.key]: v } })} /></div></section>; })}</div>
    <aside className="order-first space-y-4 lg:order-none"><div className="panel space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
      <Select label="Written for" value={id} onChange={(v) => { setId(v); setMsg(""); }} options={[["", "General draft"], ...list.map((x): [string, string] => [x.id, x.name])]} />
      {!text && others.length > 0 && <Select label="Start from another draft" value="" onChange={(k) => { if (k) { set({ sections: st.statements[k].sections }); setMsg("Copied. Rewrite “Why this programme” for this one."); } }} options={[["", "Choose a draft"], ...others.map(([k]): [string, string] => [k, list.find((x) => x.id === k)?.name ?? "General draft"])]} />}
      <div><NumberInput label="Word target" min={50} max={10000} value={w.target} placeholder={official ? String(official.words) : ""} onChange={(v) => set({ target: v })} /><p className="mt-1 text-xs text-muted">{official ? `The programme lists: ${official.text}.` : "No word count is verified for this one. Set the limit from the official page."}</p></div>
      <p><strong className="text-2xl">{check.words}</strong>{target ? ` of ${target}` : ""} words</p>
      <div aria-live="polite">{check.notes.length > 0 && <ul className="space-y-2 text-sm">{check.notes.map((n) => <li key={n.text}><strong className={n.level === "fix" ? "text-coral" : "text-amber"}>{n.level === "fix" ? "Fix" : "Consider"}:</strong> {n.text}</li>)}</ul>}</div>
      <div className="grid gap-2"><button className="btn btn-primary" disabled={!text} onClick={snapshot}>Save a version</button><button className="btn" disabled={!text} onClick={async () => { try { await navigator.clipboard.writeText(text); setMsg("Copied."); } catch { setMsg("Your browser blocked copying. Download it instead."); } }}>Copy text</button><button className="btn" disabled={!text} onClick={download}>Download text</button></div>
      <p role="status" className="text-sm text-mint">{msg}</p>
      {w.versions.length > 0 && <div><h2 className="font-semibold">Versions</h2><ul className="mt-1 divide-y divide-line text-sm">{w.versions.map((v) => <li key={v.at} className="flex items-center justify-between gap-2 py-2"><span>{new Date(v.at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}<span className="block text-muted">{v.label}</span></span><button className="btn" onClick={() => restore(v)}>Restore</button></li>)}</ul></div>}
      <p className="text-xs text-muted">Your text saves as you type. The checks compare it with <Link className="link" href="/profile">your profile</Link>; they cannot judge meaning.</p></div></aside></div>;
}
