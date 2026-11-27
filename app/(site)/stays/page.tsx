import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid } from "@/components/cards/ItemCardView";
import { PageHero } from "@/components/layout/PageHero";
import { getItems } from "@/lib/data";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Stays",
  description: "Stays in Mauritius arranged by PrimaLuxGo, by enquiry.",
  alternates: { canonical: "/stays" },
};

export default async function Stays() {
  const items = await getItems("stay");
  return (
    <>
      <PageHero kicker="Stays" title="Where you stay" intro="Resorts, hotels and villas. Tell us your dates and a planner replies." />
      <div className="wrap pb-16">
        <CardGrid items={items} />
        <aside className="plate mt-12 text-center">
          <p>Stay anywhere. We will arrange the rest.</p>
          <Link href="/transport" className="btn mt-3">
            Add private transport
          </Link>
        </aside>
      </div>
    </>
  );
}
