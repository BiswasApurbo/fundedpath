import type { Metadata } from "next";
import { Costs } from "@/components/costs";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Cost planner" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ scholarship?: string }> }) {
  const [all, q] = await Promise.all([getScholarships(), searchParams]);
  return <Costs all={all} initial={String(q.scholarship ?? "")} />;
}
