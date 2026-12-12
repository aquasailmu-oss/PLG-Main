import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Art, Divider } from "@/components/art/Art";
import { DoorLink } from "@/components/design/DoorLink";
import { Floats } from "@/components/design/Floats";
import { HeroSlideshow } from "@/components/design/HeroSlideshow";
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

const RIBBON = ["Dawn to Dusk", "Privately Yours", "Ocean", "Island", "Sky, coming soon", "Private Mauritius"];

const STEPS: Array<[string, string, string]> = [
  ["Choose", "Pick an experience, and add transport if you like.", '<path class="fp" d="M14 40 L19 35 H41 L46 40Z"/><path class="l" d="M30 35 V12"/><path class="fp" d="M29 14 L29 33 L18 33Z"/><path class="fp" d="M32 18 L32 33 L43 33Z"/><path class="t" d="M10 47 q4 -4 8 0 t8 0 t8 0 t8 0 t8 0"/>'],
  ["Personalise", "Choose your date and your number of guests.", '<rect x="12" y="14" width="36" height="32" class="fp"/><path class="l" d="M12 22 H48 M20 10 V18 M40 10 V18"/><circle cx="36" cy="34" r="5" class="fg"/><path class="t" d="M18 30 h6 M18 38 h6 M26 30 h4"/>'],
  ["Relax", "Pay securely, or let a planner confirm first.", '<path class="fg" d="M16 38 A14 14 0 0 1 44 38Z"/><path class="g" style="stroke-width:1" d="M30 18 V13 M18 24 L14 20 M42 24 L46 20"/><path class="l" d="M10 38 H50"/><path class="t" d="M16 44 H44 M22 50 H38"/>'],
];

const ARCHES: Record<string, ArtName> = { ocean: "archOceanPhoto", island: "archIslandPhoto", sky: "archSky" };

export default async function Home() {
  const [categories, items, offers] = await Promise.all([getCategories(), getItems(), getOffers()]);
  const collections = categories.filter((c) => c.kind === "collection");
  const moments = categories.filter((c) => c.kind === "moment" && items.some((i) => i.moments.includes(c.slug)));
  // Every gallery picture links to its activity (plan 1.1).
  const gallery = items.filter((i) => i.type === "activity").slice(0, 9);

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

      <section className="dz-hero on-navy">
        <div className="dz-sky" aria-hidden="true" />
        <HeroSlideshow />
        <div className="dz-scrim" aria-hidden="true" />
        <Floats
          items={[
            { symbol: "bird", at: { left: "5%", top: "16%" }, width: 140, dur: 7, dx: 30, dy: 14, depth: 1.4, desktopOnly: true, reversed: true },
            { symbol: "bird", at: { right: "5%", top: "64%" }, width: 110, dur: 9, dx: -24, dy: 10, depth: 1, desktopOnly: true, reversed: true },
          ]}
        />
        <div className="wrap dz-copy grid justify-items-center gap-4">
          <div className="rv">
            <Seal size={112} tone="gold" />
          </div>
          <p className="t-kicker rv">Private Mauritius</p>
          <h1 className="t-hero write max-w-[14ch]">Dawn to Dusk, Privately Yours.</h1>
          <p className="rv max-w-[52ch]" style={{ "--d": ".3s" } as React.CSSProperties}>
            Days on the lagoon and across the island, arranged by a planner who knows Mauritius.
          </p>
          <div className="rv mt-3 flex flex-wrap justify-center gap-3" style={{ "--d": ".45s" } as React.CSSProperties}>
            <Link href="/activities" className="btn btn-primary">
              Reserve now
            </Link>
            <PlannerButton />
          </div>
        </div>
      </section>

      <div className="ribbon" aria-hidden="true">
        <div className="ribbon-track">
          {[...RIBBON, ...RIBBON].map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </div>
      </div>

      <section aria-label="How it works" className="dz-band bg-sand/60">
        <Floats
          items={[
            { symbol: "compass", at: { right: "5%", top: "10%" }, width: 110, dur: 22, r0: -10, r1: 10, depth: 1.2, desktopOnly: true },
            { symbol: "cane", at: { left: "3%", bottom: "4%" }, width: 70, dur: 13, depth: 0.8, desktopOnly: true },
          ]}
        />
        <div className="draw-box wrap relative z-[1]">
          <svg className="dz-route" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
            <path className="g draw" pathLength="1" style={{ vectorEffect: "non-scaling-stroke" }} d="M170 20 C330 -10 500 50 500 20 S 690 -10 830 20" />
          </svg>
          <ol className="grid list-none gap-6 py-8 text-center sm:grid-cols-3">
            {STEPS.map(([title, line, icon], i) => (
              <li key={title} className="rv" style={{ "--d": `${i * 0.15}s` } as React.CSSProperties}>
                <div className="dz-disc">
                  <svg viewBox="0 0 60 60" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />
                </div>
                <p className="t-label mt-3 text-gold-ink">{title}</p>
                <p>{line}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="collections" aria-labelledby="collections-h" className="dz-band section" data-door-section>
        <Floats
          items={[
            { symbol: "rav", at: { left: "-1%", top: "6%" }, width: 150, dur: 15, r0: -6, r1: 4, depth: 1.5 },
            { symbol: "hib", at: { right: "3%", bottom: "10%" }, width: 80, dur: 11, r0: 12, r1: -10, depth: 2, desktopOnly: true },
          ]}
        />
        <div className="wrap relative z-[1] text-center">
          <h2 id="collections-h" data-door-fade className="t-h2 write">
            Three ways to see the island
          </h2>
          <ul className="mt-8 grid list-none gap-8 p-0 sm:grid-cols-3">
            {collections.map((c) => (
              <li key={c.slug} data-door-item className="rv" style={{ "--d": `${collections.indexOf(c) * 0.12}s` } as React.CSSProperties}>
                <DoorLink href={`/activities?category=${c.slug}`} slug={c.slug} soon={c.status === "coming_soon"} describedBy={c.status === "coming_soon" ? `${c.slug}-soon` : undefined} className="group door tilt block">
                  <span className="plate-arch mx-auto block max-w-[260px]">
                    <Art name={ARCHES[c.slug] ?? "archIsland"} />
                  </span>
                  <span className="t-h3 block">{c.name}</span>
                  <span className="block">{c.description}</span>
                  {c.status === "coming_soon" ? (
                    <span id={`${c.slug}-soon`} className="badge mt-2">Coming soon</span>
                  ) : (
                    <span className="t-label mt-2 inline-block border-b border-gold pb-1 group-hover:text-reef">
                      Explore {c.name}
                    </span>
                  )}
                </DoorLink>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {offers.length > 0 && (
        <section aria-labelledby="offers-h" className="section bg-sand">
          <div className="wrap">
            <h2 id="offers-h" className="t-h2 write text-center">
              Invitations
            </h2>
            <ul className="mt-8 grid list-none gap-6 p-0 md:grid-cols-3">
              {offers.slice(0, 3).map((offer) => (
                <li key={offer.id} className="plate tilt rv grid content-start gap-3 text-center">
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
              <h2 id="moments-h" className="t-h2 write">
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
          <h2 id="gallery-h" className="t-h2 write text-center">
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

      <section className="on-navy dz-band bg-abyss text-center text-cream">
        <Floats items={[{ symbol: "ship", at: { right: "6%", top: "18%" }, width: 56, dur: 7, dy: 6, depth: 1.3, desktopOnly: true, reversed: true }]} />
        <div className="wrap section relative z-[1] grid justify-items-center gap-4">
          <h2 className="t-h2 write">Tell us your dates.</h2>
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
