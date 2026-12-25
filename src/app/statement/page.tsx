import type { Metadata } from "next";
import { Statement } from "@/components/statement";
import { getProfessors, getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Statement of purpose" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ scholarship?: string }> }) {
  const [all, profs, q] = await Promise.all([getScholarships(), getProfessors(), searchParams]);
  return <Statement all={all} profs={profs} initial={String(q.scholarship ?? "")} />;
}
