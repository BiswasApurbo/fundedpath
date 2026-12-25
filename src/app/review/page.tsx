import type { Metadata } from "next";
import { ReviewView } from "@/components/review-view";
import { reviewMode } from "@/lib/admin";
import { ephemeralDatabase } from "@/lib/db";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "Sources" };
export const dynamic = "force-dynamic";
export default async function Page() { return <ReviewView all={(await getScholarships()).filter((s) => !s.isDemo)} mode={reviewMode()} ephemeral={ephemeralDatabase} />; }
