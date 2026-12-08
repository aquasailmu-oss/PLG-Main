import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid } from "@/components/cards/ItemCardView";
import { PageHero } from "@/components/layout/PageHero";
import { getItems } from "@/lib/data";
import { AIRPORT_NAME, AIRPORT_SLUG } from "@/lib/transport/config";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Transport",
  description: "Private transport with PrimaLuxGo activities, and airport transfers in Mauritius.",
  alternates: { canonical: "/transport" },
};

export default async function Transport() {
  const vehicles = await getItems("vehicle");
  return (
    <>
      <PageHero kicker="Transport" title="Getting there" intro="Add private transport to any activity, or book an airport transfer." />
      <div className="wrap grid gap-10 pb-16">
        <ul className="grid list-none gap-6 p-0 md:grid-cols-2">
          <li className="plate grid content-start justify-items-center gap-3 text-center">
            <h2 className="t-h3">Private transport</h2>
            <p>
              Choose an activity and tick “Add private transport”. You are collected from your pickup location, taken to where
              the activity starts, and brought back.
            </p>
            <Link href="/activities" className="btn btn-primary">
              Choose an activity
            </Link>
          </li>
          <li className="plate grid content-start justify-items-center gap-3 text-center">
            <h2 className="t-h3">Airport transfers</h2>
            <p>Arrival, departure or return, to and from {AIRPORT_NAME}.</p>
            <Link href={`/services/${AIRPORT_SLUG}`} className="btn btn-primary">
              Book a transfer
            </Link>
          </li>
        </ul>
        {vehicles.length > 0 && <CardGrid items={vehicles} />}
      </div>
    </>
  );
}
