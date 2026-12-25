import type { Metadata } from "next";
import { Professors } from "@/components/professors";
import { getProfessors, getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Professors" };
export const dynamic = "force-dynamic";
export default async function Page() {
  const [profs, all] = await Promise.all([getProfessors(), getScholarships()]);
  return <Professors profs={profs} oneOnly={all.filter((s) => s.oneSupervisorOnly && s.university).map((s) => s.university!)} />;
}
