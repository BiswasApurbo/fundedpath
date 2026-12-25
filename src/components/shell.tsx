"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAppState, useSaveFailed, type Settings } from "@/lib/store";

type Mod = keyof Settings["modules"];
const NAV: { href: string; label: string; module?: Mod }[] = [
  { href: "/profile", label: "Profile" }, { href: "/scholarships", label: "Scholarships" }, { href: "/eligibility", label: "Eligibility" },
  { href: "/professors", label: "Professors", module: "professors" }, { href: "/cv", label: "CV", module: "cv" }, { href: "/mail", label: "Mail", module: "mail" },
  { href: "/tracker", label: "Tracker" }, { href: "/compare", label: "Compare" }, { href: "/review", label: "Sources" }, { href: "/settings", label: "Settings" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { settings, profile } = useAppState();
  const failed = useSaveFailed();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-mint focus:p-3 focus:text-ink">Skip to content</a>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="font-display text-lg font-bold tracking-tight" onClick={() => setOpen(false)}>Funded<span className="text-mint">Path</span></Link>
          <button className="btn ml-auto lg:hidden" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
          <nav id="nav" aria-label="Main" className={`${open ? "grid grid-cols-2" : "hidden"} w-full gap-1 lg:flex lg:w-auto lg:flex-wrap`}>
            {NAV.filter((n) => !n.module || settings.modules[n.module]).map((n) => {
              const active = path === n.href || path.startsWith(`${n.href}/`);
              return <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}
                className={`rounded-md px-3 py-2 text-sm ${active ? "bg-raised font-semibold text-mint" : "text-muted hover:text-text"}`}>{n.label}</Link>;
            })}
          </nav>
        </div>
      </header>
      {profile.isDemo && <p className="border-b border-line bg-amber-dim px-4 py-2 text-center text-sm text-amber">You are using the fictional demo profile. <Link href="/profile" className="underline">Replace it with yours</Link></p>}
      {failed && <p role="alert" className="bg-coral-dim px-4 py-2 text-center text-sm text-coral">Your browser is blocking storage, so changes will be lost when you leave. Export your profile to keep it.</p>}
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-8">{children}</main>
      <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">Always confirm facts on the official page before you apply. Your profile stays in this browser.</footer>
    </div>
  );
}
