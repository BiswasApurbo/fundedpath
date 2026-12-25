import type { Metadata } from "next";
import { Offers } from "@/components/offers";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Compare offers" };
export const dynamic = "force-dynamic";
export default async function Page() { return <Offers all={await getScholarships()} />; }
