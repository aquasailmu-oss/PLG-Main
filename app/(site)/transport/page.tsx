import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid } from "@/components/cards/ItemCardView";
import { PageHero } from "@/components/layout/PageHero";
import { getItems } from "@/lib/data";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Transport",
  description: "Chauffeur-driven vehicles in Mauritius, on request.",
  alternates: { canonical: "/transport" },
};

export default async function Transport() {
  const items = await getItems("vehicle");
  return (
    <>
      <PageHero kicker="Transport" title="Arrive in comfort" intro="Add a vehicle to any activity, or ask for one on its own." />
      <div className="wrap pb-16">
        <CardGrid items={items} />
        <section aria-labelledby="how-h" className="mt-12">
          <h2 id="how-h" className="t-h2 text-center">
            How it works
          </h2>
          <ol className="mt-4 grid list-none gap-4 p-0 sm:grid-cols-3">
            {["Choose a vehicle.", "Tell us your hotel and dates.", "A planner confirms and emails your payment link."].map((step, i) => (
              <li key={step} className="plate text-center">
                <p className="t-kicker">Step {i + 1}</p>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
