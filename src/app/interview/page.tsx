import type { Metadata } from "next";
import { Interview } from "@/components/interview";
import { getProfessors, getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Interview practice" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ scholarship?: string }> }) {
  const [all, profs, q] = await Promise.all([getScholarships(), getProfessors(), searchParams]);
  return <Interview all={all} profs={profs} initial={String(q.scholarship ?? "")} />;
}
