import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid } from "@/components/cards/ItemCardView";
import { PageHero } from "@/components/layout/PageHero";
import { getItems } from "@/lib/data";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Services",
  description: "PrimaLuxGo services in Mauritius: airport transfers, private guides and concierge.",
  alternates: { canonical: "/services" },
};

export default async function Services() {
  const items = await getItems("service");
  return (
    <>
      <PageHero kicker="Services" title="Everything we arrange" intro="Airport transfers, private guides and concierge." />
      <div className="wrap pb-16">
        <CardGrid items={items} />
        <aside className="plate mt-12 text-center">
          <p>Need transport for an activity, or a journey planned from start to finish?</p>
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <Link href="/transport" className="btn">
              See transport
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
