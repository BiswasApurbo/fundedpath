import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Page not found" };
export default function NotFound() {
  return <div className="py-16 text-center"><h1 className="text-3xl font-bold">We could not find that page</h1><p className="mx-auto mt-3 max-w-md text-muted">The link may be old, or the scholarship may have been removed from the list.</p><p className="mt-6 flex flex-wrap justify-center gap-3"><Link className="btn btn-primary" href="/scholarships">Browse scholarships</Link><Link className="btn" href="/">Go home</Link></p></div>;
}
