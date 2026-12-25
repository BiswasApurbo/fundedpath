import type { Metadata } from "next";
import { Explorer } from "@/components/explorer";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Scholarships" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [all, query] = await Promise.all([getScholarships(), searchParams]);
  return <Explorer key={JSON.stringify(query)} all={all} query={query} />;
}
