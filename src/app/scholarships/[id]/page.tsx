import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Detail } from "@/components/detail";
import { getScholarship } from "@/lib/repo";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getScholarship((await params).id);
  return s ? { title: s.name, description: `${s.programme}, ${s.country}. Funding, English proof, deadline and eligibility.` } : { title: "Not found" };
}
export default async function Page({ params }: Props) {
  const s = await getScholarship((await params).id);
  if (!s) notFound();
  return <Detail s={s} />;
}
