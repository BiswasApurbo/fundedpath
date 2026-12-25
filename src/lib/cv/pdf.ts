import { jsPDF } from "jspdf";
import type { CvDoc, Template } from "./model";

/** Real, selectable text in one column, using the PDF's built-in fonts. */
export function toPdf(d: CvDoc, template: Template): { doc: jsPDF; pages: number } {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setProperties({ title: `${d.name} CV` });
  const font = template === "academic" ? "times" : "helvetica";
  const size = template === "ats" ? 9.5 : 10.5, lh = size * 1.32, m = template === "ats" ? 42 : 52;
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  let y = m + 8;
  const need = (h: number) => { if (y + h > H - m) { doc.addPage(); y = m + 8; } };
  const write = (t: string, style: "normal" | "bold" | "italic", s = size, width = W - 2 * m) => {
    doc.setFont(font, style); doc.setFontSize(s);
    for (const line of doc.splitTextToSize(t, width) as string[]) { need(lh); doc.setFont(font, style); doc.setFontSize(s); doc.text(line, m, y); y += s * 1.32; }
  };
  write(d.name, "bold", 18); if (d.contact) write(d.contact, "normal", size);
  for (const s of d.sections) {
    y += lh * 0.5; need(lh * 3.5); write(s.heading, "bold", size + 2);
    doc.setDrawColor(120); doc.setLineWidth(0.5); doc.line(m, y - lh * 0.75, W - m, y - lh * 0.75); y += lh * 0.25;
    for (const i of s.items) {
      if (i.title) {
        need(lh * 2); const top = y; const page = doc.getNumberOfPages();
        let rw = 0;
        if (i.right) { doc.setFont(font, "normal"); doc.setFontSize(size); rw = doc.getTextWidth(i.right) + 12; }
        write(i.title, "bold", size, W - 2 * m - rw);
        if (i.right && doc.getNumberOfPages() === page) { doc.setFont(font, "normal"); doc.setFontSize(size); doc.text(i.right, W - m, top, { align: "right" }); }
      }
      if (i.sub) write(i.sub, "italic");
      if (i.text) write(i.text, "normal");
      y += lh * 0.25;
    }
  }
  return { doc, pages: doc.getNumberOfPages() };
}
