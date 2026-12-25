import { mayReview } from "@/lib/admin";
import { allEdits, confirmRecord, editFact } from "@/lib/edit-store";
import { isEditable, officialUrl, parseEdit } from "@/lib/edits";

/** Every correction with its source, in the format of data/edits.json. */
export async function GET() { return Response.json(await allEdits()); }
export async function POST(req: Request) {
  if (!mayReview(req.headers.get("x-admin-token"))) return Response.json({ error: "Editing needs the admin token of this deployment." }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { id?: unknown; action?: unknown; field?: unknown; value?: unknown; sourceUrl?: unknown };
  const fail = (error: string, status = 400) => Response.json({ error }, { status });
  if (typeof b.id !== "string") return fail("Invalid request.");
  if (b.action === "confirm") { const e = await confirmRecord(b.id); return e ? fail(e, 409) : Response.json({ ok: true }); }
  if (b.action !== "edit" || !isEditable(b.field) || typeof b.value !== "string" || typeof b.sourceUrl !== "string") return fail("Invalid request.");
  const url = officialUrl(b.sourceUrl), v = parseEdit(b.field, b.value);
  if (!url) return fail("Give the https address of the official page you read.");
  if ("error" in v) return fail(v.error);
  const e = await editFact(b.id, b.field, v.value, url);
  return e ? fail(e, 409) : Response.json({ ok: true });
}
