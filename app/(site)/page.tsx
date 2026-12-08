import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Art, Divider } from "@/components/art/Art";
import { Seal } from "@/components/brand/Seal";
import { ItemVisual } from "@/components/cards/ItemVisual";
import { JsonLd } from "@/components/JsonLd";
import { PlannerButton } from "@/components/PlannerButton";
import type { ArtName } from "@/lib/art-data";
import { getCategories, getItems, getOffers, imageUrl } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { formatPrice } from "@/lib/money";
import { itemPath } from "@/lib/paths";

export const revalidate = 60;
export const metadata: Metadata = { alternates: { canonical: "/" } };

const ARCHES: Record<string, ArtName> = { ocean: "archOcean", island: "archIsland", sky: "archSky" };

export default async function Home() {
  const [categories, items, offers] = await Promise.all([getCategories(), getItems(), getOffers()]);
  const collections = categories.filter((c) => c.kind === "collection");
  const moments = categories.filter((c) => c.kind === "moment" && items.some((i) => i.moments.includes(c.slug)));
  // Every gallery picture links to its activity or stay (plan 1.1).
  const gallery = items.filter((i) => i.type === "activity" || i.type === "stay").slice(0, 9);
  const services = items.filter((i) => i.type === "service");

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Organization", name: "PrimaLuxGo", legalName: "PrimaLuxGo Co ltd", url: siteUrl() },
            { "@type": "WebSite", name: "PrimaLuxGo", url: siteUrl() },
          ],
        }}
      />

      <section className="on-navy bg-abyss text-center text-cream">
        <div className="wrap section grid justify-items-center gap-4">
          <Seal size={112} tone="gold" />
          <p className="t-kicker">Private Mauritius</p>
          <h1 className="t-hero max-w-[14ch]">Dawn to Dusk, Privately Yours.</h1>
          <p className="max-w-[52ch]">
            Days on the lagoon and across the island, arranged by a planner who knows Mauritius.
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <Link href="/activities" className="btn btn-primary">
              Reserve now
            </Link>
            <PlannerButton />
          </div>
        </div>
      </section>

      <section aria-label="How it works" className="bg-sand">
        <ol className="wrap grid list-none gap-6 py-8 text-center sm:grid-cols-3">
          {[
            ["Choose", "Pick an experience, a stay or a service."],
            ["Personalise", "Choose your date and your number of guests."],
            ["Relax", "Pay securely, or let a planner confirm first."],
          ].map(([title, line]) => (
            <li key={title}>
              <p className="t-label text-gold-ink">{title}</p>
              <p>{line}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="collections-h" className="section">
        <div className="wrap text-center">
          <h2 id="collections-h" className="t-h2">
            Three ways to see the island
          </h2>
          <ul className="mt-8 grid list-none gap-8 p-0 sm:grid-cols-3">
            {collections.map((c) => (
              <li key={c.slug}>
                <Link href={`/activities?category=${c.slug}`} className="group block">
                  <span className="mx-auto block max-w-[260px]">
                    <Art name={ARCHES[c.slug] ?? "archIsland"} />
                  </span>
                  <span className="t-h3 block">{c.name}</span>
                  <span className="block">{c.description}</span>
                  {c.status === "coming_soon" ? (
                    <span className="badge mt-2">Coming soon</span>
                  ) : (
                    <span className="t-label mt-2 inline-block border-b border-gold pb-1 group-hover:text-reef">
                      Explore {c.name}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {offers.length > 0 && (
        <section aria-labelledby="offers-h" className="section bg-sand">
          <div className="wrap">
            <h2 id="offers-h" className="t-h2 text-center">
              Invitations
            </h2>
            <ul className="mt-8 grid list-none gap-6 p-0 md:grid-cols-3">
              {offers.slice(0, 3).map((offer) => (
                <li key={offer.id} className="plate grid content-start gap-3 text-center">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <ItemVisual item={offer.item} sizes="(min-width: 834px) 360px, 100vw" />
                  </div>
                  {offer.badge && (
                    <p>
                      <span className="badge">{offer.badge}</span>
                    </p>
                  )}
                  <h3 className="t-h3">{offer.headline}</h3>
                  <p>{offer.description}</p>
                  {offer.price_from !== null && <p className="nums">From {formatPrice(offer.price_from)}</p>}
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
          </div>
        </section>
      )}

      <section aria-labelledby={moments.length ? "moments-h" : "also-h"} className={moments.length ? "section" : "pb-12"}>
        <div className="wrap text-center">
          {moments.length > 0 && (
            <>
              <p className="t-kicker">Signature Moments</p>
              <h2 id="moments-h" className="t-h2">
                For the occasion
              </h2>
              <ul className="mt-8 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
                {moments.map((m) => (
                  <li key={m.slug} className="grid">
                    <Link href={`/activities?moment=${m.slug}`} className="plate grid content-center gap-2 py-12 hover:bg-glass">
                      <span className="t-h3">{m.name}</span>
                      <span>{m.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h2 id="also-h" className={`t-label ${moments.length ? "mt-12" : ""}`}>
            Also from PrimaLuxGo
          </h2>
          <ul className="mt-4 flex list-none flex-wrap justify-center gap-3 p-0">
            {[
              { href: "/stays", label: "Stays" },
              { href: "/transport", label: "Transport" },
              ...services.map((s) => ({ href: itemPath(s), label: s.title })),
            ].map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="btn">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Divider kind="sun" />

      <section aria-labelledby="gallery-h" className="section">
        <div className="wrap">
          <h2 id="gallery-h" className="t-h2 text-center">
            The gallery
          </h2>
          <ul data-testid="gallery" className="mt-8 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3">
            {gallery.map((item) => (
              <li key={item.id}>
                <Link href={itemPath(item)} className="group block">
                  <span className="relative block aspect-[3/4] overflow-hidden border border-rule">
                    {item.images[0] ? (
                      <Image
                        src={imageUrl(item.images[0].path)}
                        alt={item.images[0].alt}
                        fill
                        sizes="(min-width: 834px) 380px, 50vw"
                        className="object-cover"
                      />
                    ) : (
                      <ItemVisual item={item} sizes="(min-width: 834px) 380px, 50vw" />
                    )}
                  </span>
                  <span className="block pt-2 group-hover:text-reef">
                    {item.title} · {item.category.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-center">
            <Link href="/activities" className="btn">
              See all activities
            </Link>
          </p>
        </div>
      </section>

      <section className="on-navy bg-abyss text-center text-cream">
        <div className="wrap section grid justify-items-center gap-4">
          <h2 className="t-h2">Tell us your dates.</h2>
          <p className="max-w-[48ch]">We will arrange the rest.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/contact" className="btn btn-primary">
              Plan my trip
            </Link>
            <PlannerButton />
          </div>
        </div>
      </section>
    </>
  );
}
