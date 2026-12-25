import type { CvDoc } from "./model";
const MAP: Record<string, string> = { "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", "$": "\\$", "&": "\\&", "#": "\\#", "%": "\\%", _: "\\_", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}", "“": "``", "”": "''", "–": "--" };
export const escapeLatex = (s: string) => s.replace(/[\\{}$&#%_~^“”–]/g, (c) => MAP[c]).replace(/\s*\n\s*/g, " ");
export function toLatex(d: CvDoc): string {
  const e = escapeLatex;
  const body = d.sections.map((s) => [`\\section*{${e(s.heading)}}`, ...s.items.map((i) => {
    const head = i.title ? `\\textbf{${e(i.title)}}${i.right ? `\\hfill ${e(i.right)}` : ""}` : "";
    return [head, i.sub && `\\textit{${e(i.sub)}}`, i.text && e(i.text)].filter(Boolean).join("\\\\\n") + "\\par\\smallskip";
  })].join("\n")).join("\n\n");
  return `% Compile with XeLaTeX or pdfLaTeX
\\documentclass[10pt,a4paper]{article}
\\usepackage[margin=1.8cm]{geometry}
\\usepackage{iftex}
\\ifPDFTeX\\usepackage[T1]{fontenc}\\usepackage[utf8]{inputenc}\\else\\usepackage{fontspec}\\fi
\\setlength{\\parindent}{0pt}
\\pagestyle{empty}
\\begin{document}
\\begin{center}{\\LARGE\\bfseries ${e(d.name)}}\\\\[2pt] ${e(d.contact)}\\end{center}

${body}

\\end{document}
`;
}
