"use client";
import { useState } from "react";
import { applyFound, readCv, type CvReading } from "@/lib/cv-import";
import { emptyProfile } from "@/lib/profile";
import { replaceProfile, useAppState } from "@/lib/store";
import { Area, Check } from "./ui";

const MAX = 10 * 1024 * 1024;
export default function CvImport({ onDone }: { onDone: (msg: string) => void }) {
  const { profile } = useAppState();
  const [now] = useState(() => new Date());
  const [text, setText] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [read, setRead] = useState<CvReading | null>(null), [on, setOn] = useState<string[]>([]);
  const base = profile.isDemo ? emptyProfile() : profile;
  const look = (t: string) => { const r = readCv(t, base, now); setRead(r); setOn([]); setMsg(r.found.length ? "" : "Nothing new was found in this text. If the PDF is a scan, it holds pictures and no text."); };
  const file = async (f: File) => {
    if (f.size > MAX) return setMsg("That file is larger than 10 MB.");
    setBusy(true); setMsg("Reading the file…"); setRead(null);
    try { look(/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name) ? (await (await import("@/lib/pdf-text")).pdfText(new Uint8Array(await f.arrayBuffer()))).text : await f.text()); }
    catch { setMsg("That file could not be read. It may be protected or damaged. Paste the text instead."); }
    setBusy(false);
  };
  const apply = () => {
    const chosen = read!.found.filter((f) => on.includes(f.id));
    const error = replaceProfile({ ...applyFound(profile, chosen, emptyProfile()), isDemo: false }, "Before importing a CV");
    if (error) return setMsg(error);
    onDone(`${chosen.length} ${chosen.length === 1 ? "item" : "items"} added from your CV. Check them below.`);
  };
  const groups = read ? [...new Set(read.found.map((f) => f.group))] : [];
  return <section aria-labelledby="cvi-h" className="panel space-y-4"><div className="flex items-start justify-between gap-3"><div><h2 id="cvi-h" className="text-xl font-semibold">Import from your CV</h2><p className="mt-1 text-sm text-muted">Read in this browser and never uploaded. You choose what to use.</p></div><button type="button" className="btn" onClick={() => onDone("")}>Close</button></div>
    {!read?.found.length && <><div><label className="label" htmlFor="cvi-f">PDF or text file</label><input id="cvi-f" type="file" className="field" accept=".pdf,.txt,.md,application/pdf,text/plain" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void file(f); }} /></div>
      <Area label="Or paste the text of your CV" rows={5} value={text} onChange={setText} /><button type="button" className="btn btn-primary" disabled={!text.trim() || busy} onClick={() => look(text)}>Read this text</button></>}
    {read && read.found.length > 0 && <><div className="flex flex-wrap gap-2"><button type="button" className="btn" onClick={() => setOn(read.found.filter((f) => f.current === null).map((f) => f.id))}>Tick all that replace nothing</button><button type="button" className="btn" onClick={() => { setRead(null); setOn([]); }}>Choose another file</button></div>
      {groups.map((g) => <fieldset key={g}><legend className="mb-2 font-semibold">{g}</legend><div className="space-y-3">{read.found.filter((f) => f.group === g).map((f) => <Check key={f.id} checked={on.includes(f.id)} onChange={(v) => setOn(v ? [...on, f.id] : on.filter((x) => x !== f.id))} label={<><strong>{f.label}:</strong> {f.value}{f.current !== null && <span className="block text-amber">Replaces: {f.current}</span>}</>} />)}</div></fieldset>)}
      <button type="button" className="btn btn-primary" disabled={!on.length} onClick={apply}>Use {on.length} {on.length === 1 ? "item" : "items"}</button><p className="text-xs text-muted">{profile.isDemo ? "This starts a new profile and removes the fictional demo one. " : ""}A backup of your current data is saved first.</p></>}
    {read && read.notes.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm text-muted">{read.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    <p role="status" className="text-sm text-amber">{msg}</p></section>;
}
