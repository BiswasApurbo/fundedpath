/** Reads the text of a PDF in reading order, one line per printed line. Blank lines mark larger gaps. Loaded only when needed. */
export const MAX_PAGES = 20;
export async function pdfText(data: Uint8Array): Promise<{ text: string; pages: number }> {
  const { getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(data);
  const out: string[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, MAX_PAGES); n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    const rows: { y: number; h: number; parts: { x: number; w: number; s: string }[] }[] = [];
    for (const it of items) {
      if (!("str" in it) || !it.str.trim()) continue;
      const x = it.transform[4], y = it.transform[5], h = it.height || 10;
      const row = rows.find((r) => Math.abs(r.y - y) < Math.min(r.h, h) * 0.4);
      if (row) row.parts.push({ x, w: it.width, s: it.str }); else rows.push({ y, h, parts: [{ x, w: it.width, s: it.str }] });
    }
    rows.sort((a, b) => b.y - a.y);
    const gaps = rows.slice(1).map((r, i) => rows[i].y - r.y).sort((a, b) => a - b), usual = gaps[Math.floor(gaps.length / 3)] ?? 0;
    rows.forEach((r, i) => {
      if (i && rows[i - 1].y - r.y > usual * 1.18) out.push("");
      r.parts.sort((a, b) => a.x - b.x);
      let end = -1, line = "";
      for (const p of r.parts) { line += (end >= 0 && p.x - end > r.h * 2 ? "\t" : end >= 0 && p.x - end > r.h * 0.15 && !line.endsWith(" ") ? " " : "") + p.s; end = p.x + p.w; }
      out.push(line.trim());
    });
    out.push("");
  }
  return { text: out.join("\n"), pages: pdf.numPages };
}
