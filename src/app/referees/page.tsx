import type { Metadata } from "next";
import { Referees } from "@/components/referees";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Referees" };
export const dynamic = "force-dynamic";
export default async function Page() { return <Referees all={await getScholarships()} />; }
