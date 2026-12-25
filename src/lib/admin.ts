import { createHash, timingSafeEqual } from "node:crypto";
/** Open during local development. In production it needs ADMIN_TOKEN, and without one it stays closed. */
export const reviewMode = (): "open" | "token" | "closed" => (process.env.ADMIN_TOKEN ? "token" : process.env.NODE_ENV === "production" ? "closed" : "open");
export function mayReview(token: string | null): boolean {
  const mode = reviewMode();
  if (mode !== "token") return mode === "open";
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(token ?? ""), h(process.env.ADMIN_TOKEN!));
}
