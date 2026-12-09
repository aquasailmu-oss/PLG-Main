import type { Metadata } from "next";
import { Art } from "@/components/art/Art";
import { LaunchForm } from "@/components/booking/LaunchForm";
import { PageHero } from "@/components/layout/PageHero";
import { PlannerButton } from "@/components/PlannerButton";

export const metadata: Metadata = {
  title: "Stays",
  description: "Stays from PrimaLuxGo are coming soon.",
  alternates: { canonical: "/stays" },
};

/** Stays are coming soon: no listings, prices, filters or booking. */
export default function Stays() {
  return (
    <>
      <PageHero kicker="Stays" title="Coming soon" intro="Stays are coming soon." />
      <div className="mx-auto grid max-w-[560px] justify-items-center gap-8 px-4 pb-16 text-center">
        <div className="w-full max-w-[220px]">
          <Art name="archIsland" />
        </div>
        <section aria-labelledby="launch-h" className="plate grid w-full gap-3 text-left">
          <h2 id="launch-h" className="t-h3 text-center">
            Hear when we launch
          </h2>
          <LaunchForm />
        </section>
        <PlannerButton message="Hello, please tell me when stays are available." />
      </div>
    </>
  );
}
