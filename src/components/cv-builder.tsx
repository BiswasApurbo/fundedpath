"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { atsCheck, unsupportedInPdf } from "@/lib/cv/ats";
import { toLatex } from "@/lib/cv/latex";
import { buildCv, coverage, cvText, scholarshipKeywords, tailor, TEMPLATES, type Template } from "@/lib/cv/model";
import { useAppState } from "@/lib/store";
import type { Scholarship } from "@/lib/types";
import { Client, Empty, ModuleGate, PageTitle, Select } from "./ui";

export function CvBuilder(props: { all: Scholarship[]; initial: string }) {
  return <><PageTitle title="CV builder">Built only from your profile. Tailoring changes the order of what you wrote; it never adds anything.</PageTitle><Client><ModuleGate module="cv"><Builder {...props} /></ModuleGate></Client></>;
}
function save(blob: Blob, name: string) { const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }

function Builder({ all, initial }: { all: Scholarship[]; initial: string }) {
  const { profile, settings } = useAppState();
  const list = all.filter((s) => settings.showDemo || !s.isDemo);
  const [template, setTemplate] = useState<Template>("ats");
  const [target, setTarget] = useState(list.some((s) => s.id === initial) ? initial : "");
  const [msg, setMsg] = useState("");
  const [now] = useState(() => new Date());
  const s = all.find((x) => x.id === target);
  const r = useMemo(() => {
    const words = s ? scholarshipKeywords(s, profile.domain, profile.subfields) : [];
    const cv = buildCv(tailor(profile, words), template);
    return { words, cv, cover: coverage(cv, words), odd: unsupportedInPdf(cvText(cv)) };
  }, [profile, s, template]);
  // The PDF library is large, so it loads after the page is usable.
  const [pages, setPages] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    import("@/lib/cv/pdf").then(({ toPdf }) => { if (live) setPages(toPdf(r.cv, template).pages); }).catch(() => undefined);
    return () => { live = false; };
  }, [r.cv, template]);
  const issues = useMemo(() => atsCheck(profile, template, pages ?? 1, now), [profile, template, pages, now]);
  if (!profile.name && !profile.education.length) return <Empty title="Your profile is empty" action={<Link className="btn btn-primary" href="/profile">Fill in my profile</Link>}>The CV is built from what you enter there.</Empty>;
  const file = `${(profile.name || "cv").replace(/[^\p{L}\p{N}]+/gu, "-")}-CV`;
  const run = async (kind: string, fn: () => void | Promise<void>) => { try { await fn(); setMsg(`${kind} downloaded.`); } catch { setMsg(`${kind} export failed. Try another format.`); } };
  return <div className="grid gap-6 lg:grid-cols-[20rem_1fr]"><div className="space-y-4">
    <div className="panel space-y-4"><Select label="Template" value={template} onChange={(v) => setTemplate(v as Template)} options={(Object.keys(TEMPLATES) as Template[]).map((t) => [t, TEMPLATES[t].label])} /><p className="text-sm text-muted">{TEMPLATES[template].note}. {pages !== null && `${pages} ${pages === 1 ? "page" : "pages"} now.`}</p>
      <Select label="Tailor to" value={target} onChange={setTarget} options={[["", "No scholarship"], ...list.map((x): [string, string] => [x.id, x.name])]} />
      <div className="grid gap-2"><button className="btn btn-primary" disabled={r.odd.length > 0} onClick={() => run("PDF", async () => { (await import("@/lib/cv/pdf")).toPdf(r.cv, template).doc.save(`${file}.pdf`); })}>Download PDF</button><button className="btn" onClick={() => run("Word file", async () => save(await (await import("@/lib/cv/docx")).toDocx(r.cv, template), `${file}.docx`))}>Download Word</button><button className="btn" onClick={() => run("LaTeX file", () => save(new Blob([toLatex(r.cv)], { type: "application/x-tex" }), `${file}.tex`))}>Download LaTeX</button></div>
      {r.odd.length > 0 && <p className="text-sm text-coral">PDF is off because its fonts cannot show: {r.odd.slice(0, 8).join(" ")}</p>}<p role="status" className="text-sm text-mint">{msg}</p></div>
    {s && <div className="panel"><h2 className="font-semibold">Keyword coverage</h2>{r.cover.percent === null ? <p className="mt-1 text-sm text-muted">This scholarship is open to all fields, so there are no topic keywords to match.</p> : <><p className="mt-1 text-2xl font-bold text-mint">{r.cover.percent}%</p><p className="text-sm text-muted">{r.cover.found.length} of {r.words.length} topic words from this record appear in your CV.</p>{r.cover.found.length > 0 && <p className="mt-2 text-sm">Found: {r.cover.found.join(", ")}</p>}{r.cover.absent.length > 0 && <p className="mt-2 text-sm text-muted">Not found: {r.cover.absent.join(", ")}. Add one to your profile only if it is true.</p>}</>}</div>}
    <div className="panel"><h2 className="font-semibold">ATS check</h2>{issues.length === 0 ? <p className="mt-1 text-sm text-mint">No problems found.</p> : <ul className="mt-2 space-y-2 text-sm">{issues.map((i) => <li key={i.text}><span className={i.level === "error" ? "font-medium text-coral" : "font-medium text-amber"}>{i.level === "error" ? "Fix" : "Consider"}:</span> {i.text}</li>)}</ul>}<Link className="link mt-3 inline-block text-sm" href="/profile">Edit my profile</Link></div></div>
    <section aria-label="CV preview" className={`h-fit min-w-0 rounded-lg bg-white p-6 text-[13px] leading-snug text-neutral-900 sm:p-10 ${template === "academic" ? "font-serif" : ""}`}><h2 className="text-2xl font-bold" style={{ fontFamily: "inherit" }}>{r.cv.name}</h2><p className="break-words">{r.cv.contact}</p>
      {r.cv.sections.map((x) => <div key={x.heading} className="mt-4"><h3 className="mb-1.5 border-b border-neutral-400 text-base font-bold" style={{ fontFamily: "inherit" }}>{x.heading}</h3>{x.items.map((i, k) => <div key={k} className="mb-2">{i.title && <p className="flex justify-between gap-4"><strong>{i.title}</strong><span className="shrink-0">{i.right}</span></p>}{i.sub && <p className="italic">{i.sub}</p>}{i.text && <p className="break-words">{i.text}</p>}</div>)}</div>)}</section></div>;
}
