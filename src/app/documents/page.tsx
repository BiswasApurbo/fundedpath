import type { Metadata } from "next";
import { Documents } from "@/components/documents";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Documents" };
export const dynamic = "force-dynamic";
export default async function Page() { return <Documents all={await getScholarships()} />; }
