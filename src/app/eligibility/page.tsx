import type { Metadata } from "next";
import { EligibilityView } from "@/components/eligibility-view";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Eligibility" };
export const dynamic = "force-dynamic";
export default async function Page() { return <EligibilityView all={await getScholarships()} />; }
