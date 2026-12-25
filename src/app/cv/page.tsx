import type { Metadata } from "next";
import { CvBuilder } from "@/components/cv-builder";
import { getScholarships } from "@/lib/repo";
export const metadata: Metadata = { title: "CV builder" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ scholarship?: string }> }) {
  return <CvBuilder all={await getScholarships()} initial={String((await searchParams).scholarship ?? "")} />;
}
