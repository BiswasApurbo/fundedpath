import type { NextRequest } from "next/server";
import type { Paper } from "@/lib/types";

/** Latest papers for one OpenAlex author id. */
export async function GET(req: NextRequest) {
  const author = req.nextUrl.searchParams.get("author") ?? "";
  if (!/^A\d{5,12}$/.test(author)) return Response.json({ error: "Invalid author id." }, { status: 400 });
  const from = `${new Date().getUTCFullYear() - 1}-01-01`;
  const url = `https://api.openalex.org/works?filter=author.id:${author},from_publication_date:${from},has_doi:true,type:article|preprint|conference-paper&sort=publication_date:desc&per-page=8&select=title,publication_year,doi`;
  try {
    const r = await fetch(url, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { results: { title: string | null; publication_year: number; doi: string | null }[] };
    const papers: Paper[] = j.results.flatMap((w) => (w.title && w.doi ? [{ title: w.title.replace(/<[^>]+>/g, ""), year: w.publication_year, url: w.doi }] : []));
    return Response.json({ papers });
  } catch {
    return Response.json({ error: "OpenAlex could not be reached." }, { status: 503 });
  }
}
