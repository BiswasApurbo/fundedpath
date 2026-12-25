import type { Metadata } from "next";
import { Visa } from "@/components/visa";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Visa and departure" };
export const dynamic = "force-dynamic";
export default async function Page() { return <Visa all={await getScholarships()} />; }
