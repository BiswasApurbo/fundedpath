"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div role="alert" className="py-16 text-center"><h1 className="text-3xl font-bold">This page could not load</h1><p className="mx-auto mt-3 max-w-md text-muted">Your saved data is safe in this browser. If you run this copy yourself, check that <code>npm run db:seed</code> has been run.</p><button className="btn btn-primary mt-6" onClick={reset}>Try again</button></div>;
}
