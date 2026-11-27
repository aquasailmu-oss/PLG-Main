import type { Metadata } from "next";
import Link from "next/link";
import { ItemVisual } from "@/components/cards/ItemVisual";
import { PageHero } from "@/components/layout/PageHero";
import { PlannerButton } from "@/components/PlannerButton";
import { getOffers } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { itemPath } from "@/lib/paths";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Offers",
  description: "Seasonal invitations from PrimaLuxGo.",
  alternates: { canonical: "/offers" },
};

export default async function Offers() {
  const offers = await getOffers();
  return (
    <>
      <PageHero kicker="Offers" title="Invitations" intro="Seasonal invitations, each pointing to its experience." />
      <div className="wrap pb-16">
        {offers.length === 0 ? (
          <div className="notice flex flex-wrap items-center justify-between gap-3">
            <p>There is no current offer. A planner can still arrange something for your dates.</p>
            <PlannerButton />
          </div>
        ) : (
          <ul className="grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => (
              <li key={offer.id} className="plate grid content-start gap-3 text-center">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <ItemVisual item={offer.item} sizes="(min-width: 1100px) 360px, 100vw" />
                </div>
                {offer.badge && (
                  <p>
                    <span className="badge">{offer.badge}</span>
                  </p>
                )}
                <h2 className="t-h3">{offer.headline}</h2>
                <p>{offer.description}</p>
                {offer.price_from !== null && <p className="nums">From {formatPrice(offer.price_from)}</p>}
                {offer.valid_to && <p className="t-small">Until {formatDate(offer.valid_to)}</p>}
                <Link
                  href={`${itemPath(offer.item)}?book=1#reserve`}
                  className="btn btn-primary justify-self-center"
                  aria-label={`Reserve: ${offer.headline}`}
                >
                  Reserve
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
