import type { Metadata } from "next";
import Link from "next/link";
import { Divider } from "@/components/art/Art";
import { PageHero } from "@/components/layout/PageHero";
import { PlannerButton } from "@/components/PlannerButton";

export const metadata: Metadata = {
  title: "About",
  description: "PrimaLuxGo arranges private experiences in Mauritius.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <>
      <PageHero kicker="About" title="Private, unhurried days" />
      <div className="mx-auto grid max-w-[70ch] gap-8 px-4 pb-16">
        <p>
          PrimaLuxGo Co ltd is a luxury tour operator in Mauritius. We arrange private experiences, stays, transport and
          services for couples, families and celebration groups.
        </p>
        <section>
          <h2 className="t-h2">How we work</h2>
          <p>
            Fixed experiences can be reserved and paid on this site. Anything that depends on weather or on a partner is
            confirmed by a planner first, and only then paid.
          </p>
        </section>
        <section>
          <h2 className="t-h2">Our standards</h2>
          <p className="notice">
            Placeholder: our story, planners, licence, insurance and partner standards will be added once confirmed.
          </p>
        </section>
        <Divider kind="rays" />
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/activities" className="btn btn-primary">
            Reserve now
          </Link>
          <PlannerButton />
        </div>
      </div>
    </>
  );
}
