import type { Metadata } from "next";
import { MailWriter } from "@/components/mail-writer";
import { getProfessors, getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Mail writer" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ scholarship?: string; professor?: string; kind?: string; referee?: string }> }) {
  const [profs, all, q] = await Promise.all([getProfessors(), getScholarships(), searchParams]);
  return <MailWriter profs={profs} all={all} initial={{ scholarship: String(q.scholarship ?? ""), professor: String(q.professor ?? ""), kind: String(q.kind ?? ""), referee: String(q.referee ?? "0") }} />;
}
