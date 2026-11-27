import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid } from "@/components/cards/ItemCardView";
import { PageHero } from "@/components/layout/PageHero";
import { getItems } from "@/lib/data";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Services",
  description: "All PrimaLuxGo services in Mauritius: private guides, concierge and chauffeur transfers.",
  alternates: { canonical: "/services" },
};

export default async function Services() {
  const items = await getItems("service");
  return (
    <>
      <PageHero kicker="Services" title="Everything we arrange" intro="Private guides, concierge and chauffeur transfers." />
      <div className="wrap pb-16">
        <CardGrid items={items} />
        <aside className="plate mt-12 text-center">
          <p>Need a car for the day, or a journey planned from start to finish?</p>
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <Link href="/transport" className="btn">
              See the vehicles
            </Link>
            <Link href="/contact" className="btn">
              Plan my trip
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
