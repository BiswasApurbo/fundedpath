"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";
import { COUNTRIES } from "@/lib/countries";
import { DOMAINS } from "@/lib/domains";
import { completeness, demoProfile, emptyProfile, ieltsOverall, type Profile } from "@/lib/profile";
import { packFiles, readPacked, unpackFiles } from "@/lib/files";
import { deleteEverything, exportState, importState, replaceProfile, setProfile, useAppState } from "@/lib/store";
import { Area, Check, Client, Explain, Input, NumberInput, PageTitle, Select } from "./ui";

// Loaded only when someone imports a CV.
const CvImport = dynamic(() => import("./cv-import"), { loading: () => <p role="status" className="panel">Loading…</p> });
const countryOptions: [string, string][] = [["", "Choose a country"], ...COUNTRIES.map((c): [string, string] => [c, c])];
const Section = ({ id, title, children, intro }: { id: string; title: string; children: React.ReactNode; intro?: string }) =>
  <section id={id} aria-labelledby={`${id}-t`} className="panel scroll-mt-4"><h2 id={`${id}-t`} className="text-xl font-semibold">{title}</h2>{intro && <p className="mt-1 text-sm text-muted">{intro}</p>}<div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div></section>;

type ListKey = "education" | "publications" | "projects" | "experience" | "referees";
function ListEditor<K extends ListKey>({ k, noun, blank, render }: { k: K; noun: string; blank: Profile[K][number]; render: (item: Profile[K][number], set: (patch: Partial<Profile[K][number]>) => void) => React.ReactNode }) {
  const { profile } = useAppState();
  const items = profile[k] as Profile[K][number][];
  const save = (next: Profile[K][number][]) => setProfile({ [k]: next } as Partial<Profile>);
  return <div className="space-y-4 sm:col-span-2">
    {items.map((it, i) => <fieldset key={i} className="rounded-lg border border-line p-4"><legend className="px-1 text-sm font-medium text-muted">{noun} {i + 1}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{render(it, (patch) => save(items.map((x, j) => (j === i ? { ...x, ...patch } : x))))}</div>
      <button type="button" className="btn mt-4" onClick={() => save(items.filter((_, j) => j !== i))}>Remove {noun.toLowerCase()} {i + 1}</button></fieldset>)}
    <button type="button" className="btn" onClick={() => save([...items, k === "referees" ? { ...blank, id: `ref-${crypto.randomUUID()}` } : blank])}>Add {noun.toLowerCase()}</button>
  </div>;
}

export function ProfileForm() { return <><PageTitle title="Your profile">Saved in this browser as you type. No account, and nothing is uploaded.</PageTitle><Client><Form /></Client></>; }

function Form() {
  const { profile: p, vault } = useAppState();
  const [cv, setCv] = useState(false);
  const stored = vault.filter((d) => d.file);
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [skill, setSkill] = useState("");
  const c = completeness(p);
  const subs = DOMAINS.find((d) => d.id === p.domain)?.subs ?? [];
  const overall = ieltsOverall(p.ielts);
  const hasData = c.percent > 0;
  const addSkills = () => { const s = skill.split(",").map((x) => x.trim().slice(0, 80)).filter((x) => x && !p.skills.includes(x)); if (s.length) setProfile({ skills: [...p.skills, ...new Set(s)] }); setSkill(""); };
  const download = async (withFiles: boolean) => {
    let json = exportState(), note = withFiles || !stored.length ? "" : " Attached files are not in it.";
    if (withFiles) try { const r = await packFiles(json, stored.map((d) => d.id)); json = r.json; note = ` ${r.packed} attached ${r.packed === 1 ? "file is" : "files are"} in it.${r.missing ? ` ${r.missing} could not be found in this browser.` : ""}`; } catch { setMsg("The attached files could not be read. Use “Export as JSON” without them."); return; }
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = "fundedpath-export.json"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg(`Exported your profile, settings and tracking data.${note}`);
  };
  const upload = async (f: File) => {
    const raw = await f.text(), error = importState(raw);
    if (error) return setMsg(error);
    const packed = readPacked(raw);
    const r = await unpackFiles(packed, new Set((JSON.parse(raw).vault ?? []).map((d: { id: string }) => d.id)));
    setMsg(`Imported.${r.restored ? ` ${r.restored} attached ${r.restored === 1 ? "file" : "files"} restored.` : ""}${r.failed ? ` ${r.failed} could not be stored.` : ""}`);
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <div className="min-w-0 space-y-6">{cv && <CvImport onDone={(m) => { setCv(false); setMsg(m); }} />}<form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
        <Section id="basics" title="About you">
          <Input label="Full name" value={p.name} autoComplete="name" onChange={(name) => setProfile({ name, isDemo: false })} />
          <Select label="Citizenship" value={p.citizenship} options={countryOptions} onChange={(citizenship) => setProfile({ citizenship })} />
          <Input label="Date of birth" type="date" value={p.dateOfBirth} hint="Used only to check age limits." onChange={(dateOfBirth) => setProfile({ dateOfBirth })} />
          <Input label="Email" type="email" value={p.email} autoComplete="email" hint="For your CV and drafts." onChange={(email) => setProfile({ email })} />
          <Input label="Phone" type="tel" value={p.phone} autoComplete="tel" onChange={(phone) => setProfile({ phone })} />
          <Input label="City and country" value={p.location} onChange={(location) => setProfile({ location })} />
          <Input label="Website or profile link" type="url" value={p.website} onChange={(website) => setProfile({ website })} />
          <div className="sm:col-span-2"><Area label="Short summary" value={p.summary} hint="Two sentences for the top of your CV." onChange={(summary) => setProfile({ summary })} /></div>
        </Section>
        <Section id="field" title="Field and target">
          <Select label="Domain" value={p.domain} options={[["", "Choose a domain"], ...DOMAINS.map((d): [string, string] => [d.id, d.label])]} onChange={(domain) => setProfile({ domain, subfields: [] })} />
          <Select label="Degree you want" value={p.degreeTarget} options={[["", "Choose a degree"], ["MSc", "Master's"], ["PhD", "PhD"]]} onChange={(v) => setProfile({ degreeTarget: v as Profile["degreeTarget"] })} />
          {subs.length > 0 && <fieldset className="sm:col-span-2"><legend className="label">Sub-fields</legend><div className="grid gap-1 sm:grid-cols-2">{subs.map((s) => <Check key={s.id} label={s.label} checked={p.subfields.includes(s.id)} onChange={(on) => setProfile({ subfields: on ? [...p.subfields, s.id] : p.subfields.filter((x) => x !== s.id) })} />)}</div></fieldset>}
          <div className="sm:col-span-2"><Select label="Add a target country" value="" options={countryOptions.filter(([v]) => !p.targetCountries.includes(v) || v === "")} onChange={(v) => v && setProfile({ targetCountries: [...p.targetCountries, v] })} />
            <Tags items={p.targetCountries} onRemove={(x) => setProfile({ targetCountries: p.targetCountries.filter((t) => t !== x) })} /></div>
        </Section>
        <Section id="academics" title="Academics">
          <Select label="Highest completed degree" value={p.highestDegree} options={[["", "Choose"], ["none", "No degree yet"], ["bachelor", "Bachelor's"], ["master", "Master's"]]} onChange={(v) => setProfile({ highestDegree: v as Profile["highestDegree"] })} />
          <div className="self-end"><Check label="I am in the final year of my next degree" checked={p.finalYear} onChange={(finalYear) => setProfile({ finalYear })} /></div>
          <NumberInput label="CGPA" value={p.cgpa} min={0} max={100} step="0.01" onChange={(cgpa) => setProfile({ cgpa })} />
          <div><Select label="CGPA scale" value={String(p.cgpaScale)} options={[["4", "Out of 4"], ["5", "Out of 5"], ["10", "Out of 10"], ["100", "Percentage"]]} onChange={(v) => setProfile({ cgpaScale: Number(v) })} />{p.cgpa !== null && p.cgpa > p.cgpaScale && <p role="alert" className="mt-1 text-sm text-coral">CGPA {p.cgpa} is higher than the scale. Check both.</p>}<Explain term="cgpa" /></div>
          <ListEditor k="education" noun="Education entry" blank={{ degree: "", institution: "", start: "", end: "", detail: "" }} render={(e, set) => <>
            <Input label="Degree" value={e.degree} onChange={(degree) => set({ degree })} /><Input label="Institution" value={e.institution} onChange={(institution) => set({ institution })} />
            <Input label="Start" type="month" value={e.start} onChange={(start) => set({ start })} /><Input label="End" type="month" value={e.end} hint="Leave empty if ongoing." onChange={(end) => set({ end })} />
            <div className="sm:col-span-2"><Input label="Details" value={e.detail} onChange={(detail) => set({ detail })} /></div></>} />
        </Section>
        <Section id="english" title="English proof">
          {(["listening", "reading", "writing", "speaking"] as const).map((m) => <NumberInput key={m} label={`IELTS ${m}`} min={0} max={9} step="0.5" value={p.ielts[m]} onChange={(v) => setProfile({ ielts: { ...p.ielts, [m]: v === null ? null : Math.round(v * 2) / 2 } })} />)}
          <p className="text-sm sm:col-span-2" aria-live="polite">{overall === null ? <span className="text-muted">Enter all four modules to get your overall band.</span> : <>Overall band: <strong className="text-mint">{overall.toFixed(1)}</strong></>}</p>
          <div className="sm:col-span-2"><Check label="I can get an MOI (Medium of Instruction) certificate" checked={p.moiAvailable} onChange={(moiAvailable) => setProfile({ moiAvailable })} /><Explain term="moi" /></div>
        </Section>
        <Section id="research" title="Projects, publications and skills">
          <ListEditor k="projects" noun="Project" blank={{ title: "", description: "", result: "", tech: "" }} render={(e, set) => <>
            <Input label="Title" value={e.title} onChange={(title) => set({ title })} /><Input label="Tools used" value={e.tech} onChange={(tech) => set({ tech })} />
            <div className="sm:col-span-2"><Area label="What you did" rows={2} value={e.description} onChange={(description) => set({ description })} /></div>
            <div className="sm:col-span-2"><Input label="Measurable result" value={e.result} hint={/\d/.test(e.result) ? undefined : "What number changed? For example accuracy, users, time saved or cost. Use only results you can prove."} onChange={(result) => set({ result })} /></div></>} />
          <ListEditor k="publications" noun="Publication" blank={{ title: "", venue: "", year: "", authors: "", url: "" }} render={(e, set) => <>
            <Input label="Title" value={e.title} onChange={(title) => set({ title })} /><Input label="Authors" value={e.authors} onChange={(authors) => set({ authors })} /><Input label="Journal or conference" value={e.venue} onChange={(venue) => set({ venue })} />
            <Input label="Year" inputMode="numeric" value={e.year} onChange={(year) => set({ year })} /><Input label="Link" type="url" value={e.url} onChange={(url) => set({ url })} /></>} />
          <div className="sm:col-span-2"><div className="flex items-end gap-2"><div className="flex-1"><Input label="Add skills" value={skill} hint="Separate several with commas, then press Enter." onChange={setSkill} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkills(); } }} /></div><button type="button" className="btn mb-5" onClick={addSkills}>Add</button></div>
            <Tags items={p.skills} onRemove={(x) => setProfile({ skills: p.skills.filter((s) => s !== x) })} /></div>
        </Section>
        <Section id="work" title="Work experience" intro="Some scholarships count hours, so dates and weekly hours matter.">
          <ListEditor k="experience" noun="Job" blank={{ title: "", organisation: "", start: "", end: "", hoursPerWeek: null, summary: "" }} render={(e, set) => <>
            <Input label="Job title" value={e.title} onChange={(title) => set({ title })} /><Input label="Organisation" value={e.organisation} onChange={(organisation) => set({ organisation })} />
            <Input label="Start" type="month" value={e.start} onChange={(start) => set({ start })} /><Input label="End" type="month" value={e.end} hint="Leave empty if this is your current job." onChange={(end) => set({ end })} />
            <NumberInput label="Hours per week" min={0} max={80} value={e.hoursPerWeek} onChange={(hoursPerWeek) => set({ hoursPerWeek })} /><div className="sm:col-span-2"><Area label="What you did" rows={2} value={e.summary} onChange={(summary) => set({ summary })} /></div></>} />
        </Section>
        <Section id="referees" title="Referees" intro="Ask each person before you list them."><div className="sm:col-span-2"><Explain term="referee" /></div>
          <ListEditor k="referees" noun="Referee" blank={{ id: "", name: "", position: "", institution: "", email: "", relation: "" }} render={(e, set) => <>
            <Input label="Name" value={e.name} onChange={(name) => set({ name })} /><Input label="Position" value={e.position} onChange={(position) => set({ position })} /><Input label="Institution" value={e.institution} onChange={(institution) => set({ institution })} />
            <Input label="Email" type="email" value={e.email} onChange={(email) => set({ email })} /><Input label="How they know you" value={e.relation} onChange={(relation) => set({ relation })} /></>} />
        </Section>
        <Section id="money" title="Money and family">
          <NumberInput label="Yearly budget" min={0} value={p.budget} onChange={(budget) => setProfile({ budget })} />
          <Select label="Budget currency" value={p.budgetCurrency} options={["USD", "EUR", "GBP", "BDT"].map((x): [string, string] => [x, x])} onChange={(budgetCurrency) => setProfile({ budgetCurrency })} />
          <div className="sm:col-span-2"><Check label="I need support for a spouse or dependents" checked={p.needsSpouseSupport} onChange={(needsSpouseSupport) => setProfile({ needsSpouseSupport })} /></div>
        </Section>
      </form></div>
      <aside className="order-first space-y-4 lg:order-none"><div className="panel lg:sticky lg:top-4">
        <h2 className="font-semibold">{c.percent}% complete</h2>
        <div className="mt-2 h-2 overflow-hidden rounded bg-raised" role="progressbar" aria-label="Profile completeness" aria-valuenow={c.percent} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-mint" style={{ width: `${c.percent}%` }} /></div>
        {c.missing.length > 0 ? <><p className="mt-4 text-sm font-medium">Still needed</p><ul className="mt-1 space-y-1 text-sm">{c.missing.map((m) => <li key={m.label}><a className="link" href={`#${m.anchor}`}>{m.label}</a></li>)}</ul></> : <p className="mt-3 text-sm text-muted">Everything needed for a full check is here.</p>}
        <Link className="btn btn-primary mt-4 w-full" href="/eligibility">See my verdicts</Link>
        <div className="mt-5 grid gap-2 border-t border-line pt-4">
          <button className="btn" onClick={() => setCv(true)}>Import from a CV</button><button className="btn" onClick={() => void download(false)}>Export as JSON</button>{stored.length > 0 && <button className="btn" onClick={() => void download(true)}>Export with files</button>}<button className="btn" onClick={() => file.current?.click()}>Import JSON</button>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="Import JSON file" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f && (!hasData || confirm("Replace everything saved in this browser with that file? A backup of your current data is kept in Settings."))) await upload(f); }} />
          <button className="btn" onClick={() => { if (!hasData || confirm("Replace your profile with the fictional demo profile?")) setMsg(replaceProfile(demoProfile(), "Before loading the demo profile") ?? "Loaded the fictional demo profile.");  }}>Load demo profile</button>
          <button className="btn" onClick={() => { if (confirm("Clear your profile? Tracking data stays.")) setMsg(replaceProfile(emptyProfile(), "Before clearing the profile") ?? "Profile cleared. A backup is in Settings.");  }}>Clear profile</button>
          <button className="btn" onClick={() => { if (confirm("Delete everything FundedPath saved in this browser, including backups and stored files? This cannot be undone.")) void deleteEverything().then(() => setMsg("All saved data deleted."));  }}>Delete all data</button>
        </div><p role="status" className="mt-3 text-sm text-mint">{msg}</p></div></aside>
    </div>
  );
}
function Tags({ items, onRemove }: { items: string[]; onRemove: (x: string) => void }) {
  if (!items.length) return null;
  return <ul className="mt-2 flex flex-wrap gap-2">{items.map((x) => <li key={x}><button type="button" className="rounded-md bg-raised px-3 py-1.5 text-sm hover:bg-coral-dim" onClick={() => onRemove(x)} aria-label={`Remove ${x}`}>{x} <span aria-hidden>×</span></button></li>)}</ul>;
}
