import type { Metadata } from "next";
import { Compare } from "@/components/compare";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Compare" };
export const dynamic = "force-dynamic";
export default async function Page() { return <Compare all={await getScholarships()} />; }
