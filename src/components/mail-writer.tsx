"use client";
import Link from "next/link";
import { useState } from "react";
import { DAY } from "@/lib/deadline";
import { flagClaims, MAIL_TEMPLATES, mailWarnings, renderMail, wordCount, type MailKind } from "@/lib/mail";
import { matchProfessor } from "@/lib/professor-match";
import { workKey } from "@/lib/referees";
import { OUTREACH_STATUSES, setOutreach, update, useAppState } from "@/lib/store";
import type { Professor, Scholarship } from "@/lib/types";
import { STATUS_LABEL } from "./professors";
import { Area, Client, Empty, Input, ModuleGate, PageTitle, Select } from "./ui";

type Props = { profs: Professor[]; all: Scholarship[]; initial: { scholarship: string; professor: string; kind: string; referee: string } };
export function MailWriter(props: Props) {
  return <><PageTitle title="Mail writer">Drafts from your profile and the records here. FundedPath cannot send email: you copy the draft or open it in your own mail app.</PageTitle><Client><ModuleGate module="mail"><Writer {...props} /><Tracker profs={props.profs} /></ModuleGate></Client></>;
}
function Writer({ profs, all, initial }: Props) {
  const { profile, settings, outreach, drafts, refereeWork } = useAppState();
  const [now] = useState(() => new Date());
  const people = profs.filter((p) => settings.showDemo || !p.isDemo).map((p) => ({ p, score: matchProfessor(profile, p, now).score })).sort((a, b) => b.score - a.score).map((x) => x.p);
  const programmes = all.filter((s) => settings.showDemo || !s.isDemo);
  const [kind, setKind] = useState<MailKind>(Object.hasOwn(MAIL_TEMPLATES, initial.kind) ? (initial.kind as MailKind) : "first-contact");
  const [profId, setProf] = useState(() => {
    const target = programmes.find((s) => s.id === initial.scholarship);
    return people.find((p) => p.id === initial.professor)?.id ?? (target ? people.find((p) => p.university === target.university)?.id : "") ?? "";
  });
  const [schId, setSch] = useState(programmes.some((s) => s.id === initial.scholarship) ? initial.scholarship : "");
  const [refIdx, setRef] = useState(profile.referees[Number(initial.referee)] ? initial.referee : "0");
  const [msg, setMsg] = useState("");
  const needs = MAIL_TEMPLATES[kind].needs as readonly string[];
  const professor = needs.includes("professor") ? profs.find((p) => p.id === profId) : null;
  const scholarship = all.find((s) => s.id === schId) ?? null;
  const referee = needs.includes("referee") ? profile.referees[Number(refIdx)] : null;
  const due = scholarship && referee ? refereeWork[workKey(scholarship.id, referee.id)]?.due : "";
  const ctx = { professor, scholarship, referee, due, emailedOn: professor ? outreach[professor.id]?.emailedOn : "" };
  const result = renderMail(kind, profile, ctx, now);
  const key = [kind, professor?.id ?? "", schId, referee ? refIdx : ""].join("|");
  const edited = drafts[key];
  const draft = result.ok ? { ...result.draft, ...edited } : null;
  const edit = (patch: { subject?: string; body?: string }) => draft && update((s) => ({ ...s, drafts: { ...s.drafts, [key]: { subject: draft.subject, body: draft.body, ...patch } } }));
  const revert = () => update((s) => { const d = { ...s.drafts }; delete d[key]; return { ...s, drafts: d }; });
  const flags = draft ? flagClaims(draft.body, profile, ctx) : [];
  const warnings = mailWarnings(kind, professor, profs, all, outreach, now);
  const words = draft ? wordCount(draft.body) : 0;
  const today = now.toISOString().slice(0, 10);
  const markSent = () => { if (!professor) return; setOutreach(professor.id, { status: "emailed", emailedOn: today, followUpDue: new Date(now.getTime() + 10 * DAY).toISOString().slice(0, 10), scholarshipId: schId }); setMsg("Marked as emailed today. Follow-up due in 10 days."); };
  const noteDraft = () => { if (professor && kind === "first-contact" && !outreach[professor.id]) setOutreach(professor.id, { status: "drafted", scholarshipId: schId }); };
  return <div className="grid gap-6 lg:grid-cols-[20rem_1fr]"><div className="panel h-fit space-y-4">
    <Select label="Template" value={kind} onChange={(v) => { setKind(v as MailKind); setMsg(""); }} options={(Object.keys(MAIL_TEMPLATES) as MailKind[]).map((k) => [k, MAIL_TEMPLATES[k].label])} />
    {needs.includes("professor") && <Select label="Professor" value={profId} onChange={setProf} options={[["", "Choose a professor"], ...people.map((p): [string, string] => [p.id, p.name])]} />}
    <Select label={needs.includes("scholarship") ? "Scholarship" : "Scholarship (optional)"} value={schId} onChange={setSch} options={[["", needs.includes("scholarship") ? "Choose a scholarship" : "None"], ...programmes.map((s): [string, string] => [s.id, s.name])]} />
    {needs.includes("referee") && profile.referees.length > 0 && <Select label="Referee" value={refIdx} onChange={setRef} options={profile.referees.map((r, i) => [String(i), r.name || `Referee ${i + 1}`])} />}
    {professor?.papers.length ? <p className="text-sm text-muted">Read the paper you mention before you send this. <a className="link" href={(matchProfessor(profile, professor, now).bestPaper ?? professor.papers[0]).url} target="_blank" rel="noreferrer">Open it</a></p> : null}</div>
    <div className="min-w-0 space-y-4">
      {warnings.map((w) => <p key={w} role="alert" className="rounded-lg bg-amber-dim p-4 text-sm text-amber">{w}</p>)}
      {!draft || !result.ok ? <Empty title="This draft needs a little more" action={<Link className="btn" href="/profile">Edit my profile</Link>}>{result.ok ? "" : `Still needed: ${result.missing.join(", ")}.`}</Empty> : <section className="panel space-y-4" aria-label="Draft">
        <p className="text-sm">To: {draft.to ? <span className="break-all">{draft.to}</span> : <span className="text-muted">No verified address. Find it on the official page.</span>}</p>
        <Input label="Subject" value={draft.subject} onChange={(subject) => edit({ subject })} /><Area label="Message" rows={18} value={draft.body} onChange={(body) => edit({ body })} />
        <p className={`text-sm ${kind === "first-contact" && (words < 180 || words > 220) ? "text-amber" : "text-muted"}`}>{words} words{kind === "first-contact" && (words < 180 ? ". Aim for 180 to 220; this is short." : words > 220 ? ". Aim for 180 to 220; this is long." : ", within the 180 to 220 target")}</p>
        {flags.length > 0 && <div role="status" className="rounded-lg bg-coral-dim p-4 text-sm"><h2 className="font-semibold text-coral">Check these claims</h2><ul className="mt-2 space-y-2">{flags.map((f) => <li key={f.sentence}>“{f.sentence}”<span className="block text-muted">{f.why}</span></li>)}</ul></div>}
        <div className="flex flex-wrap gap-2"><button className="btn btn-primary" onClick={async () => { try { await navigator.clipboard.writeText(`Subject: ${draft.subject}\n\n${draft.body}`); noteDraft(); setMsg("Copied."); } catch { setMsg("Your browser blocked copying. Select the text and copy it yourself."); } }}>Copy draft</button>
          <a className="btn" onClick={noteDraft} href={`mailto:${encodeURIComponent(draft.to)}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body.replace(/\n/g, "\r\n"))}`}>Open in my mail app</a>
          {professor && kind !== "thank-you" && <button className="btn" onClick={markSent}>I sent this</button>}{edited && <button className="btn" onClick={revert}>Undo my edits</button>}</div><p role="status" className="text-sm text-mint">{msg}</p></section>}
    </div></div>;
}
function Tracker({ profs }: { profs: Professor[] }) {
  const { outreach } = useAppState();
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const rows = profs.filter((p) => outreach[p.id] && outreach[p.id].status !== "not-contacted");
  return <section className="panel mt-8"><h2 className="text-xl font-semibold">Outreach tracker</h2>{rows.length === 0 ? <p className="mt-2 text-sm text-muted">Nobody contacted yet. Copy a draft or press “I sent this” and the professor appears here.</p> : <ul className="mt-3 divide-y divide-line">{rows.map((p) => { const o = outreach[p.id]; const due = o.followUpDue && o.followUpDue <= today && o.status === "emailed"; return <li key={p.id} className="grid items-end gap-3 py-4 sm:grid-cols-4"><div><p className="font-medium">{p.name}</p><p className="text-sm text-muted">{p.university}</p>{due && <p className="text-sm font-medium text-amber">Follow-up due</p>}</div>
    <Select label="Status" value={o.status} onChange={(v) => setOutreach(p.id, { status: v as typeof o.status })} options={OUTREACH_STATUSES.map((x) => [x, STATUS_LABEL[x]])} /><Input label="Emailed on" type="date" value={o.emailedOn} onChange={(emailedOn) => setOutreach(p.id, { emailedOn })} /><Input label="Follow up on" type="date" value={o.followUpDue} onChange={(followUpDue) => setOutreach(p.id, { followUpDue })} /></li>; })}</ul>}</section>;
}
