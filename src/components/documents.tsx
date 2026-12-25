"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { checklist, expiry, fileAdvice, formatSize, isDone, KIND_LABEL, MAX_FILE, type ChecklistItem } from "@/lib/documents";
import { deleteFile, getFile, putFile } from "@/lib/files";
import { DOC_KINDS, toggleDoc, update, useAppState, type DocKind, type VaultDoc } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { Check, Chip, Client, Empty, Input, ModuleGate, PageTitle, Select, type Tone } from "./ui";

const STATUS: Record<ChecklistItem["status"], [Tone, string, string]> = { ready: ["mint", "Ready", "✓"], ticked: ["mint", "Ticked", "✓"], expired: ["coral", "Expires too early", "!"], missing: ["amber", "Missing", "○"], optional: ["plain", "Optional", "–"] };
export function Checklist({ s }: { s: Scholarship }) {
  const st = useAppState();
  const [now] = useState(() => new Date());
  const items = checklist(s, st, now);
  if (!items.length) return <p className="text-sm text-muted">The document list is not verified. See the official page.</p>;
  return <ul className="space-y-2">{items.map((i) => <li key={i.text}><Check label={<>{i.text} {i.status !== "ticked" && <Chip tone={STATUS[i.status][0]} icon={STATUS[i.status][2]}>{STATUS[i.status][1]}</Chip>}</>} hint={i.note || undefined} checked={isDone(i)} disabled={i.status === "ready"} onChange={() => toggleDoc(s.id, i.text)} /></li>)}</ul>;
}

export function Documents({ all }: { all: Scholarship[] }) {
  return <><PageTitle title="Documents">Store each document once. Checklists tick themselves when a stored document covers a requirement.</PageTitle><Client><ModuleGate module="vault"><Vault all={all} /></ModuleGate></Client></>;
}
const HINT: Partial<Record<DocKind, string>> = { english: "IELTS and TOEFL results are normally valid for two years from the test date.", passport: "Many countries want a passport that stays valid well beyond your arrival. Check the visa rules.", medical: "Medical certificates often have a short validity." };

function Vault({ all }: { all: Scholarship[] }) {
  const st = useAppState();
  const [now] = useState(() => new Date());
  const [kind, setKind] = useState<DocKind>("transcript");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const tracked = all.filter((s) => st.apps[s.id] || st.shortlist.includes(s.id));
  const add = (e: React.FormEvent) => { e.preventDefault();
    const doc: VaultDoc = { id: crypto.randomUUID(), kind, name: name.trim() || KIND_LABEL[kind], expiresOn: "", note: "", addedOn: now.toISOString().slice(0, 10), forIds: [], file: null };
    update((s) => ({ ...s, vault: [doc, ...s.vault] })); setName(""); setMsg(`${doc.name} added.`); };
  const alerts = st.vault.map((d) => ({ d, x: expiry(d, now) })).filter(({ x }) => x.state === "expired" || x.state === "soon");
  return <div className="grid gap-6 lg:grid-cols-2"><section aria-labelledby="vault-h"><h2 id="vault-h" className="mb-3 text-xl font-semibold">Your vault ({st.vault.length})</h2>
    <form onSubmit={add} className="panel mb-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"><Select label="Type" value={kind} onChange={(v) => setKind(v as DocKind)} options={DOC_KINDS.map((k) => [k, KIND_LABEL[k]])} /><Input label="Name" value={name} placeholder={KIND_LABEL[kind]} onChange={setName} /><button className="btn btn-primary">Add document</button></form>
    <p role="status" className="mb-2 text-sm text-mint">{msg}</p>
    {alerts.map(({ d, x }) => <p key={d.id} className={`mb-2 rounded-lg p-3 text-sm ${x.state === "expired" ? "bg-coral-dim text-coral" : "bg-amber-dim text-amber"}`}>{d.name}: {x.text}.</p>)}
    {st.vault.length ? <ul className="space-y-3">{st.vault.map((d) => <Doc key={d.id} d={d} tracked={tracked} now={now} say={setMsg} />)}</ul> : <p className="text-sm text-muted">Nothing stored yet. You can add a document without attaching its file.</p>}
    <p className="mt-4 text-xs text-muted">Files stay in this browser and are never uploaded. Clearing your browser data deletes them, so keep your originals.</p></section>
    <section aria-labelledby="lists-h"><h2 id="lists-h" className="mb-3 text-xl font-semibold">Checklists</h2>{tracked.length ? <ul className="space-y-4">{tracked.map((s) => { const items = checklist(s, st, now); const done = items.filter(isDone).length; return <li key={s.id} className="panel"><h3 className="font-semibold"><Link className="hover:text-mint" href={`/scholarships/${s.id}`}>{s.name}</Link></h3>{items.length > 0 && <p className="mb-3 text-sm text-muted">{done} of {items.length} ready</p>}<Checklist s={s} /></li>; })}</ul> : <Empty title="No checklists yet" action={<Link className="btn" href="/scholarships">Find scholarships</Link>}>Shortlist or track a scholarship and its document list appears here.</Empty>}
      <div className="panel mt-4 text-sm"><h3 className="font-semibold">Files and portals</h3><p className="mt-1 text-muted">Upload limits of each portal are not verified here, so follow the limit shown on the upload page. These habits are safe nearly everywhere:</p><ul className="mt-2 list-disc space-y-1 pl-5 text-muted"><li>One PDF per document, with all pages in order</li><li>Under 2 MB where the text stays readable</li><li>Plain file names, such as Surname-Transcript.pdf</li><li>Scans in colour with stamps and signatures visible</li></ul></div></section></div>;
}
function Doc({ d, tracked, now, say }: { d: VaultDoc; tracked: Scholarship[]; now: Date; say: (m: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const x = expiry(d, now);
  const set = (patch: Partial<VaultDoc>) => update((s) => ({ ...s, vault: s.vault.map((v) => (v.id === d.id ? { ...v, ...patch } : v)) }));
  const attach = async (f: File) => {
    if (f.size > MAX_FILE) return say(`${f.name} is ${formatSize(f.size)}. The limit here is 10 MB.`);
    try { await putFile(d.id, f); set({ file: { name: f.name, size: f.size, type: f.type } }); say(`${f.name} stored in this browser.`); }
    catch { say("Your browser could not store the file. The document entry is still saved."); }
  };
  const download = async () => {
    const f = await getFile(d.id).catch(() => undefined);
    if (!f) return say("The file is not in this browser. It may have been added on another device. Attach it again.");
    const url = URL.createObjectURL(f); const a = document.createElement("a"); a.href = url; a.download = d.file!.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const remove = async () => { if (!confirm(`Delete ${d.name} from your vault${d.file ? ", with its stored file" : ""}?`)) return; await deleteFile(d.id).catch(() => undefined); update((s) => ({ ...s, vault: s.vault.filter((v) => v.id !== d.id) })); say(`${d.name} deleted.`); };
  return <li className="panel"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h3 className="break-words font-semibold">{d.name}</h3><p className="text-sm text-muted">{KIND_LABEL[d.kind]}{d.file ? `, ${formatSize(d.file.size)}` : ", no file attached"}</p></div>{x.state !== "none" && <Chip tone={x.state === "ok" ? "mint" : x.state === "soon" ? "amber" : "coral"} icon={x.state === "ok" ? "✓" : "!"}>{x.state === "expired" ? "Expired" : x.state === "soon" ? "Expires soon" : "Valid"}</Chip>}</div>
    {d.file && fileAdvice(d.file).map((t) => <p key={t} className="mt-2 text-sm text-amber">{t}</p>)}
    <div className="mt-3 flex flex-wrap gap-2"><button className="btn" onClick={() => input.current?.click()}>{d.file ? "Replace file" : "Attach file"}</button>{d.file && <button className="btn" onClick={download}>Download</button>}<input ref={input} type="file" className="hidden" tabIndex={-1} aria-label={`File for ${d.name}`} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void attach(f); }} /></div>
    <details className="mt-3 text-sm"><summary className="py-1">Edit</summary><div className="mt-2 grid gap-3 sm:grid-cols-2"><Input label="Name" value={d.name} onChange={(v) => set({ name: v })} /><Input label="Expires on" type="date" value={d.expiresOn} hint={HINT[d.kind]} onChange={(expiresOn) => set({ expiresOn })} /><div className="sm:col-span-2"><Input label="Note" value={d.note} onChange={(note) => set({ note })} /></div>
      {tracked.length > 0 && <fieldset className="sm:col-span-2"><legend className="label">Made for</legend><p className="mb-1 text-xs text-muted">Statements, plans, letters and forms count only for the scholarships you choose here.</p>{tracked.map((s) => <Check key={s.id} label={s.name} checked={d.forIds.includes(s.id)} onChange={(on) => set({ forIds: on ? [...d.forIds, s.id] : d.forIds.filter((i) => i !== s.id) })} />)}</fieldset>}</div><button className="btn mt-3" onClick={remove}>Delete document</button></details></li>;
}
