import type { Metadata } from "next";
import Link from "next/link";
import { AirportPanel } from "@/components/booking/AirportPanel";
import { PlannerButton } from "@/components/PlannerButton";
import { PageHero } from "@/components/layout/PageHero";
import { bookingMode } from "@/lib/booking-mode";
import { getItem } from "@/lib/data";
import { livePayments } from "@/lib/payments";
import { AIRPORT_NAME, AIRPORT_SLUG } from "@/lib/transport/config";
import { FLEET } from "@/lib/transport/fleet";
import { transportConfig } from "@/lib/transport/load";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Transport",
  description: "Airport transfers and private transport with PrimaLuxGo activities in Mauritius.",
  alternates: { canonical: "/transport" },
};

export default async function Transport() {
  const airport = await getItem("service", AIRPORT_SLUG);
  return (
    <>
      <PageHero kicker="Transport" title="Getting there" intro="Book an airport transfer, or add private transport to any activity." />
      <div className="wrap grid gap-12 pb-16">
        <section aria-labelledby="fleet-h" className="grid gap-4 text-center">
          <h2 id="fleet-h" className="t-h2">
            Our vehicles
          </h2>
          <ul className="mx-auto grid w-full max-w-[760px] list-none gap-4 p-0 sm:grid-cols-2">
            {FLEET.map((v) => (
              <li key={v.id} className="plate">
                <h3 className="t-h3">{v.name}</h3>
                <p className="t-label mt-1">{v.capacity}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="with-h" className="plate mx-auto grid max-w-[760px] justify-items-center gap-3 text-center">
          <h2 id="with-h" className="t-h3">
            Private transport with an activity
          </h2>
          <p>
            Choose an activity and tick “Add private transport”. Pick a vehicle and your pickup location: you are collected,
            taken to where the activity starts, and brought back.
          </p>
          <Link href="/activities" className="btn btn-primary">
            Choose an activity
          </Link>
        </section>

        <section id="reserve" aria-labelledby="airport-h" className="plate mx-auto grid w-full max-w-[560px] scroll-mt-24 gap-3">
          <h2 id="airport-h" className="t-h3 text-center">
            Airport transfer
          </h2>
          <p className="text-center">Arrival, departure or return, to and from {AIRPORT_NAME}.</p>
          {airport ? (
            <AirportPanel slug={AIRPORT_SLUG} config={transportConfig()} instant={bookingMode(airport, livePayments()) === "instant"} />
          ) : (
            <div className="grid justify-items-center gap-3">
              <p>Airport transfers are not open for booking yet.</p>
              <PlannerButton message="Hello, I would like an airport transfer." className="btn btn-primary" />
            </div>
          )}
        </section>
      </div>
    </>
  );
}
