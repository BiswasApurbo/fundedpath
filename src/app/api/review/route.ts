import { mayReview } from "@/lib/admin";
import { reviewChange } from "@/lib/checker";

export async function POST(req: Request) {
  if (!mayReview(req.headers.get("x-admin-token"))) return Response.json({ error: "Reviewing needs the admin token of this deployment." }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { id?: unknown; action?: unknown };
  if (typeof b.id !== "string" || (b.action !== "approve" && b.action !== "dismiss")) return Response.json({ error: "Invalid request." }, { status: 400 });
  return (await reviewChange(b.id, b.action)) ? Response.json({ ok: true }) : Response.json({ error: "Nothing to review for this record." }, { status: 409 });
}
