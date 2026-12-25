import Link from "next/link";
import { getScholarships } from "@/lib/repo";
import { computeFunding } from "@/lib/funding";
import { Alerts } from "@/components/alerts";
import { HomeProgress } from "@/components/home-progress";

export const dynamic = "force-dynamic";
export default async function Home() {
  const all = await getScholarships(), sourced = all.filter((s) => !s.isDemo);
  const verified = sourced.filter((s) => s.verification === "verified").length;
  const funded = sourced.filter((s) => computeFunding(s).verdict === "Fully Funded").length;
  return (
    <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-start">
      <section className="lg:pt-8">
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Enter your profile once. See what you can really apply for.</h1>
        <p className="mt-5 max-w-xl text-lg text-muted">Each verdict comes with its proof, its deadline and, if you are not eligible, the exact rule that blocks you. Anything we could not confirm says “Not verified”.</p>
        <div className="mt-7 flex flex-wrap gap-3"><Link className="btn btn-primary" href="/profile">Set up my profile</Link><Link className="btn" href="/scholarships">Browse scholarships</Link></div>
        <p className="mt-8 border-l-2 border-mint pl-4 text-sm text-muted">{sourced.length} real scholarship records, each linked to its official page. {verified} are fully checked and {sourced.length - verified} still have open questions. {funded} meet our strict rule for “fully funded”: 100% tuition and a stipend.</p>
      </section>
      <div><Alerts all={all} /><HomeProgress /></div>
    </div>
  );
}
