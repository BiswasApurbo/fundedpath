import type { Metadata } from "next";
import { Explorer } from "@/components/explorer";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Scholarships" };
export const dynamic = "force-dynamic";
export default async function Page() { return <Explorer all={await getScholarships()} />; }
