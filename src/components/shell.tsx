"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dismissDamaged, useAppState, useDamaged, useSaveFailed, type Settings } from "@/lib/store";

type Mod = keyof Settings["modules"];
type Item = { href: string; label: string; module?: Mod };
const GROUPS: { label: string; items: Item[] }[] = [
  { label: "Find", items: [{ href: "/scholarships", label: "Scholarships" }, { href: "/eligibility", label: "Eligibility" }, { href: "/professors", label: "Professors", module: "professors" }, { href: "/compare", label: "Compare" }] },
  { label: "Prepare", items: [{ href: "/documents", label: "Documents", module: "vault" }, { href: "/cv", label: "CV", module: "cv" }, { href: "/statement", label: "Statement", module: "statement" }, { href: "/referees", label: "Referees", module: "referees" }, { href: "/mail", label: "Mail", module: "mail" }, { href: "/interview", label: "Interview", module: "interview" }] },
  { label: "Decide", items: [{ href: "/costs", label: "Costs", module: "cost" }, { href: "/offers", label: "Offers", module: "offers" }, { href: "/visa", label: "Visa and departure", module: "visa" }] },
  { label: "More", items: [{ href: "/review", label: "Sources and data quality" }, { href: "/settings", label: "Settings and backups" }] },
];
const online = (fn: () => void) => { window.addEventListener("online", fn); window.addEventListener("offline", fn); return () => { window.removeEventListener("online", fn); window.removeEventListener("offline", fn); }; };
const isAt = (path: string, href: string) => path === href || path.startsWith(`${href}/`);
const itemClass = (on: boolean) => `block rounded-md px-3 py-2 text-sm ${on ? "bg-raised font-semibold text-mint" : "text-muted hover:text-text"}`;

function Group({ label, items, path, open, setOpen }: { label: string; items: Item[]; path: string; open: boolean; setOpen: (v: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", away); document.addEventListener("focusin", away); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); document.removeEventListener("keydown", key); };
  }, [open, setOpen]);
  const here = items.some((i) => isAt(path, i.href));
  return <div ref={box} className="relative">
    <button ref={button} type="button" aria-expanded={open} aria-controls={`nav-${label}`} onClick={() => setOpen(!open)} className={`flex min-h-10 items-center gap-1.5 rounded-md px-3 py-2 text-sm ${here ? "font-semibold text-mint" : "text-muted hover:text-text"}`}>{label}<span aria-hidden className={`text-[0.6rem] ${open ? "rotate-180" : ""}`}>▼</span></button>
    <ul id={`nav-${label}`} hidden={!open} className="absolute left-0 top-full z-40 mt-1 w-56 rounded-xl border border-line bg-panel p-2 shadow-xl">{items.map((i) => <li key={i.href}><Link href={i.href} prefetch={open ? undefined : false} aria-current={isAt(path, i.href) ? "page" : undefined} onClick={() => setOpen(false)} className={itemClass(isAt(path, i.href))}>{i.label}</Link></li>)}</ul></div>;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { settings, profile } = useAppState();
  const failed = useSaveFailed(), damaged = useDamaged();
  const isOnline = useSyncExternalStore(online, () => navigator.onLine, () => true);
  // Keeps the last copy of each page, so saved work opens without a connection. Off in development, where it would serve old code.
  useEffect(() => { if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined); }, []);
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState("");
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !i.module || settings.modules[i.module]) })).filter((g) => g.items.length);
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-mint focus:p-3 focus:text-ink">Skip to content</a>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="font-display text-lg font-bold tracking-tight" onClick={() => setOpen(false)}>Funded<span className="text-mint">Path</span></Link>
          <button className="btn ml-auto md:hidden" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            <Link href="/profile" aria-current={isAt(path, "/profile") ? "page" : undefined} className={itemClass(isAt(path, "/profile"))}>Profile</Link>
            {groups.slice(0, 2).map((g) => <Group key={g.label} {...g} path={path} open={group === g.label} setOpen={(v) => setGroup(v ? g.label : "")} />)}
            <Link href="/tracker" aria-current={isAt(path, "/tracker") ? "page" : undefined} className={itemClass(isAt(path, "/tracker"))}>Tracker</Link>
            {groups.slice(2).map((g) => <Group key={g.label} {...g} path={path} open={group === g.label} setOpen={(v) => setGroup(v ? g.label : "")} />)}
          </nav>
          {open && <nav id="nav" aria-label="Main" className="w-full space-y-3 pb-2 md:hidden">
            {[{ label: "You", items: [{ href: "/profile", label: "Profile" }, { href: "/tracker", label: "Tracker" }] as Item[] }, ...groups].map((g) => <div key={g.label}><p className="px-3 text-xs text-muted">{g.label}</p><ul className="grid grid-cols-2 gap-1">{g.items.map((i) => <li key={i.href}><Link href={i.href} aria-current={isAt(path, i.href) ? "page" : undefined} onClick={() => setOpen(false)} className={itemClass(isAt(path, i.href))}>{i.label}</Link></li>)}</ul></div>)}
          </nav>}
        </div>
      </header>
      {profile.isDemo && <p className="border-b border-line bg-amber-dim px-4 py-2 text-center text-sm text-amber">You are using the fictional demo profile. <Link href="/profile" className="underline">Replace it with yours</Link></p>}
      {!isOnline && <p role="status" className="border-b border-line bg-sky-dim px-4 py-2 text-center text-sm text-sky">You are offline. Your saved work is available, and changes stay in this browser. Scholarship facts are from your last visit.</p>}
      {failed && <p role="alert" className="bg-coral-dim px-4 py-2 text-center text-sm text-coral">Your browser is blocking storage, so changes will be lost when you leave. Export your profile to keep it.</p>}
      {damaged.length > 0 && <p role="alert" className="bg-coral-dim px-4 py-3 text-center text-sm text-coral">Part of your saved data was damaged and had to be reset: {damaged.join(", ")}. The original is kept in <Link className="underline" href="/settings#backups">Backups</Link>. <button className="ml-2 underline" onClick={dismissDamaged}>Dismiss</button></p>}
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none sm:py-8">{children}</main>
      <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">Always confirm facts on the official page before you apply. Your profile stays in this browser.</footer>
    </div>
  );
}
