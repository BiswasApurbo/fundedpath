/** Daily exchange rates from a keyless public service. Without it, the app shows original currencies. */
export async function GET() {
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/USD", { next: { revalidate: 43_200 }, signal: AbortSignal.timeout(6000) });
    const j = await r.json();
    if (!r.ok || j.result !== "success") throw new Error("bad response");
    return Response.json({ base: "USD", date: new Date(j.time_last_update_unix * 1000).toISOString().slice(0, 10), rates: j.rates });
  } catch {
    return Response.json({ error: "Exchange rates are unavailable." }, { status: 503 });
  }
}
