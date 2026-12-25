"use client";
/** Last resort, when even the page frame fails. It has no styles or data of its own. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="en"><body style={{ background: "#0d1312", color: "#e8efec", fontFamily: "system-ui, sans-serif", padding: "4rem 1rem", textAlign: "center" }}><title>FundedPath</title><h1>FundedPath could not open</h1><p>Your saved data is still in this browser.</p><button onClick={reset} style={{ padding: "0.75rem 1.25rem", fontSize: "1rem" }}>Try again</button></body></html>;
}
