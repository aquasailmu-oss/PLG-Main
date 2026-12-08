import type { Metadata } from "next";
import { CardGrid } from "@/components/cards/ItemCardView";
import { PageHero } from "@/components/layout/PageHero";
import { PlannerButton } from "@/components/PlannerButton";
import { getCategories, getItems } from "@/lib/data";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Stays",
  description: "Stays from PrimaLuxGo are coming soon.",
  alternates: { canonical: "/stays" },
};

export default async function Stays() {
  const soon = (await getCategories()).find((c) => c.slug === "stays")?.status === "coming_soon";
  return (
    <>
      <PageHero kicker="Stays" title={soon ? "Coming soon" : "Where you stay"} />
      <div className="wrap pb-16">
        {soon ? (
          <div className="grid justify-items-center gap-4 text-center">
            <p>Stays are coming soon.</p>
            <PlannerButton message="Hello, please tell me when stays are available." className="btn btn-primary" />
          </div>
        ) : (
          <CardGrid items={await getItems("stay")} />
        )}
      </div>
    </>
  );
}
