import { runRefresh } from "@/lib/checker";
export const maxDuration = 60;

/** Only stored official URLs are fetched, and each at most once every 10 minutes. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (body.id !== undefined && (typeof body.id !== "string" || !/^[a-z0-9-]{1,80}$/.test(body.id))) return Response.json({ error: "Invalid id." }, { status: 400 });
  try { return Response.json(await runRefresh(body.id)); }
  catch (e) { console.error(e); return Response.json({ error: "The check could not run." }, { status: 500 }); }
}
