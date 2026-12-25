import { BorderStyle, Document, HeadingLevel, Packer, Paragraph, TabStopType, TextRun } from "docx";
import type { CvDoc, Template } from "./model";

export function toDocx(d: CvDoc, template: Template): Promise<Blob> {
  const font = template === "academic" ? "Times New Roman" : "Arial";
  const size = template === "ats" ? 19 : 21;
  const p = (text: string, o: { bold?: boolean; italics?: boolean; after?: number } = {}) => new Paragraph({ spacing: { after: o.after ?? 0 }, children: [new TextRun({ text, font, size, bold: o.bold, italics: o.italics })] });
  const children = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: d.name, font, size: 36, bold: true, color: "000000" })] }), p(d.contact, { after: 80 }),
    ...d.sections.flatMap((s) => [
      new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 140, after: 60 }, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "777777", space: 1 } }, children: [new TextRun({ text: s.heading, font, size: size + 4, bold: true, color: "000000" })] }),
      ...s.items.flatMap((i) => {
        const out: Paragraph[] = [];
        if (i.title) out.push(new Paragraph({ tabStops: [{ type: TabStopType.RIGHT, position: 9900 }], children: [new TextRun({ text: i.title, font, size, bold: true }), ...(i.right ? [new TextRun({ text: `\t${i.right}`, font, size })] : [])] }));
        if (i.sub) out.push(p(i.sub, { italics: true }));
        if (i.text) out.push(p(i.text, { after: 60 }));
        return out;
      })]),
  ];
  return Packer.toBlob(new Document({ title: `${d.name} CV`, sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } } }, children }] }));
}
