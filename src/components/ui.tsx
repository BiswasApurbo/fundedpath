"use client";
import Link from "next/link";
import { Component, useId } from "react";
import type { FundingVerdict } from "@/lib/funding";
import { GLOSSARY, type Term } from "@/lib/glossary";
import { useAppState, useHydrated, type Settings } from "@/lib/store";
import type { VerificationStatus } from "@/lib/types";

const TONES = { mint: "bg-mint-dim text-mint", amber: "bg-amber-dim text-amber", coral: "bg-coral-dim text-coral", sky: "bg-sky-dim text-sky", plain: "bg-raised text-muted" };
export type Tone = keyof typeof TONES;
/** Colour is never the only signal: statuses also carry a symbol and words. */
export const Chip = ({ tone = "plain", icon, children }: { tone?: Tone; icon?: string; children: React.ReactNode }) => <span className={`chip ${TONES[tone]}`}>{icon && <span aria-hidden>{icon}</span>}{children}</span>;

export const FundingChip = ({ verdict }: { verdict: FundingVerdict }) =>
  <Chip icon={verdict === "Fully Funded" ? "●" : verdict === "Partially Funded" ? "◐" : verdict === "Self-Funded" ? "○" : "?"} tone={verdict === "Fully Funded" ? "mint" : verdict === "Partially Funded" ? "sky" : verdict === "Self-Funded" ? "amber" : "plain"}>{verdict === "Not verified" ? "Funding not verified" : verdict}</Chip>;
const VERIFY: Record<VerificationStatus, [Tone, string, string]> = {
  verified: ["mint", "Verified", "✓"], stale: ["amber", "Stale: re-check", "↻"], "change-flagged": ["coral", "Source changed", "!"], unverified: ["plain", "Unverified: verify before applying", "?"],
};
export const VerifyChip = ({ status }: { status: VerificationStatus }) => <Chip tone={VERIFY[status][0]} icon={VERIFY[status][2]}>{VERIFY[status][1]}</Chip>;

export function PageTitle({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div className="max-w-2xl"><h1 className="text-3xl font-bold tracking-tight">{title}</h1>{children && <p className="mt-2 text-muted">{children}</p>}</div>{action}</div>;
}
/** Keeps a crash inside one part of the page. Saved data is not touched. */
export class Guard extends Component<{ children: React.ReactNode; small?: boolean }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error("A part of the page failed:", e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div role="alert" className={`panel text-center ${this.props.small ? "mb-6" : "py-10"}`}><h2 className="text-lg font-semibold">This part stopped working</h2><p className="mx-auto mt-2 max-w-md text-muted">Your saved data was not changed. Try again, or export a copy from your profile first.</p><div className="mt-4 flex flex-wrap justify-center gap-2"><button className="btn btn-primary" onClick={() => this.setState({ failed: false })}>Try again</button><a className="btn" href="/profile">Open profile</a></div></div>;
  }
}
/** Renders browser-only content after hydration. */
export function Client({ children }: { children: React.ReactNode }) {
  return useHydrated() ? <Guard>{children}</Guard> : <p role="status" className="py-16 text-center text-muted">Loading your saved data…</p>;
}
export function ModuleGate({ module, children }: { module: keyof Settings["modules"]; children: React.ReactNode }) {
  const { settings } = useAppState();
  if (settings.modules[module]) return <>{children}</>;
  return <Empty title="This module is turned off" action={<Link className="btn" href="/settings">Open settings</Link>}>You can turn it back on in Settings.</Empty>;
}
export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return <div className="panel py-10 text-center"><h2 className="text-lg font-semibold">{title}</h2>{children && <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>}{action && <div className="mt-4 flex justify-center gap-2">{action}</div>}</div>;
}

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> & { label: string; hint?: string; onChange: (v: string) => void };
export function Input({ label, hint, onChange, ...rest }: InputProps) {
  const id = useId();
  return <div><label className="label" htmlFor={id}>{label}</label><input id={id} className="field" aria-describedby={hint ? `${id}h` : undefined} onChange={(e) => onChange(e.target.value)} {...rest} />{hint && <p id={`${id}h`} className="mt-1 text-xs text-muted">{hint}</p>}</div>;
}
export function NumberInput({ value, onChange, ...rest }: Omit<InputProps, "value" | "onChange"> & { value: number | null; onChange: (v: number | null) => void }) {
  return <Input type="number" value={value ?? ""} onChange={(v) => {
    const n = v === "" ? null : Number(v);
    if (n === null) return onChange(null);
    if (!Number.isFinite(n)) return;
    onChange(Math.min(rest.max !== undefined ? Number(rest.max) : Infinity, Math.max(rest.min !== undefined ? Number(rest.min) : -Infinity, n)));
  }} {...rest} />;
}
export function Area({ label, hint, value, onChange, rows = 3, hideLabel }: { label: string; hideLabel?: boolean; hint?: string; value: string; onChange: (v: string) => void; rows?: number }) {
  const id = useId();
  return <div><label className={hideLabel ? "sr-only" : "label"} htmlFor={id}>{label}</label><textarea id={id} rows={rows} className="field" value={value} aria-describedby={hint ? `${id}h` : undefined} onChange={(e) => onChange(e.target.value)} />{hint && <p id={`${id}h`} className="mt-1 text-xs text-muted">{hint}</p>}</div>;
}
export function Select({ label, value, onChange, options, hideLabel }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; hideLabel?: boolean }) {
  const id = useId();
  return <div><label className={hideLabel ? "sr-only" : "label"} htmlFor={id}>{label}</label><select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>;
}
export function Check({ label, checked, onChange, hint, disabled }: { label: React.ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: string; disabled?: boolean }) {
  return <label className="flex min-h-8 items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-mint" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /><span>{label}{hint && <span className="block text-xs text-muted">{hint}</span>}</span></label>;
}
/** English term, with a simple Bangla explanation when that setting is on. */
export function Explain({ term }: { term: Term }) {
  const { settings } = useAppState();
  if (!settings.bangla) return null;
  return <span lang="bn" className="mt-1 block text-sm font-normal leading-relaxed text-sky">{GLOSSARY[term].bn}</span>;
}
export const NotVerified = () => <span className="text-muted italic">Not verified</span>;
