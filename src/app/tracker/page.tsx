import type { Metadata } from "next";
import { Tracker } from "@/components/tracker";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Tracker" };
export const dynamic = "force-dynamic";
export default async function Page() { return <Tracker all={await getScholarships()} />; }
