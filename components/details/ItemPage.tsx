import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MauritiusMap } from "@/components/art/MauritiusMap";
import { AirportPanel } from "@/components/booking/AirportPanel";
import { BookingPanel } from "@/components/booking/BookingPanel";
import { EnquiryForm } from "@/components/booking/EnquiryForm";
import { CardGrid, comingSoon } from "@/components/cards/ItemCardView";
import { ItemVisual } from "@/components/cards/ItemVisual";
import { JsonLd } from "@/components/JsonLd";
import { WatchSection } from "@/components/media/WatchSection";
import { PlannerButton } from "@/components/PlannerButton";
import { Price } from "@/components/Price";
import { bookingMode } from "@/lib/booking-mode";
import { getItem, getItems, getPackageRule, imageUrl } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { livePayments } from "@/lib/payments";
import { formatPrice } from "@/lib/money";
import { coastLabel, tbcFields } from "@/lib/tbc";
import { AIRPORT_SLUG } from "@/lib/transport/config";
import { transportConfig } from "@/lib/transport/load";
import { itemPath, SECTION_PATH } from "@/lib/paths";
import type { ItemDetail, ItemType } from "@/lib/types";

const SECTION_NAME: Record<ItemType, string> = {
  activity: "Activities",
  service: "Services",
  stay: "Stays",
  vehicle: "Transport",
};

export async function itemMetadata(type: ItemType, slug: string): Promise<Metadata> {
  const item = await getItem(type, slug);
  if (!item) return { title: "Not found" };
  const path = itemPath(item);
  const description = item.summary || item.description.slice(0, 160);
  return {
    title: item.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: item.title,
      description,
      url: path,
      images: item.images.slice(0, 1).map((i) => ({ url: imageUrl(i.path), alt: i.alt })),
    },
    // Sample and unfinished (TBC) pages stay out of search engines.
    robots: item.is_placeholder || tbcFields(item).length > 0 ? { index: false, follow: true } : undefined,
  };
}

function structuredData(item: ItemDetail): Record<string, unknown> {
  const url = `${siteUrl()}${itemPath(item)}`;
  // A price is published as an offer only when it is real.
  const offer =
    item.price !== null && item.price_unit !== null && !item.is_placeholder
      ? { offers: { "@type": "Offer", price: item.price.toFixed(2), priceCurrency: item.currency, url } }
      : {};
  return {
    "@context": "https://schema.org",
    "@type": item.type === "activity" ? "TouristTrip" : "Product",
    name: item.title,
    description: item.description || item.summary,
    url,
    ...(item.images.length ? { image: item.images.map((i) => imageUrl(i.path)) } : {}),
    ...(item.type === "activity" ? { provider: { "@type": "Organization", name: "PrimaLuxGo" } } : { brand: "PrimaLuxGo" }),
    ...offer,
  };
}

function List({ title, items, tbc }: { title: string; items: string[]; tbc: boolean }) {
  if (items.length === 0 && !tbc) return null;
  return (
    <div>
      <h2 className="t-label">{title}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-gold">
        {(items.length ? items : ["TBC"]).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

export async function ItemPage({ type, slug }: { type: ItemType; slug: string }) {
  const item = await getItem(type, slug);
  if (!item) notFound();

  const mode = bookingMode(item, livePayments());
  const soon = comingSoon(item);
  const [siblings, rule, airportService] = await Promise.all([
    getItems(type),
    type === "activity" ? getPackageRule() : null,
    type === "activity" ? getItem("service", AIRPORT_SLUG) : null,
  ]);
  const isAirport = item.slug === AIRPORT_SLUG;
  // Facts that have not been supplied are shown as TBC for these.
  const showTbc = type === "activity" || isAirport;
  const related = siblings
    .filter((s) => s.id !== item.id && s.category_id === item.category_id)
    .sort((a, b) => Number(b.subcategory_id === item.subcategory_id) - Number(a.subcategory_id === item.subcategory_id))
    .slice(0, 3);
  // The package works both ways: a cruise offers the thrills, a thrill points to the cruises.
  const paired = (subcategoryId: string) =>
    siblings.filter((s) => s.subcategory_id === subcategoryId && !comingSoon(s));
  const bundleOptions = rule && item.subcategory_id === rule.host_subcategory_id ? paired(rule.addon_subcategory_id) : [];
  const bundleHosts = rule && item.subcategory_id === rule.addon_subcategory_id ? paired(rule.host_subcategory_id) : [];
  const saving =
    rule?.discount_type && rule.discount_value !== null
      ? rule.discount_type === "percent"
        ? `${rule.discount_value}%`
        : formatPrice(rule.discount_value)
      : null; // TBC: no saving is claimed
  const isActivity = type === "activity";
  // Add-ons with no price yet cannot be ticked; they are described on the page instead.
  const parts = item.add_ons.filter((a) => a.price === null || a.price_unit === null);
  const mapQuery = item.location_name ? `${item.location_name}, Mauritius` : "Mauritius";
  const message = `Hello, I would like to ask about ${item.title}.`;
  const panelTitle = soon ? "Coming soon" : { instant: "Reserve", request: "Request to book", enquiry: "Enquire" }[mode];

  return (
    <>
      <JsonLd data={structuredData(item)} />
      <div className="wrap pt-6">
        <nav aria-label="Breadcrumb" className="t-small">
          <Link href={SECTION_PATH[type]} className="link">
            {SECTION_NAME[type]}
          </Link>{" "}
          / {item.title}
        </nav>
        <header className="py-8 text-center">
          <p className="t-kicker">{[item.category.name, item.subcategory?.name].filter(Boolean).join(" · ")}</p>
          <h1 className="t-h1">{item.title}</h1>
          <p className="mx-auto mt-2 max-w-[60ch]">{item.summary}</p>
          {!item.is_placeholder && tbcFields(item).length > 0 && (
            <p className="notice mx-auto mt-4 max-w-[60ch]">Details marked TBC are still to be confirmed.</p>
          )}
          {item.is_placeholder && (
            <p className="notice mx-auto mt-4 max-w-[60ch]">
              Sample content: the description, price and details on this page are placeholders, not an offer.
            </p>
          )}
        </header>

        <section aria-label="Gallery" className="grid gap-3 sm:grid-cols-3">
          <div className="relative aspect-[16/10] overflow-hidden sm:col-span-3">
            <ItemVisual item={item} sizes="(min-width: 1200px) 1136px, 100vw" priority />
          </div>
          {item.images.slice(1).map((image) => (
            <div key={image.id} className="relative aspect-[4/3] overflow-hidden">
              <Image
                src={imageUrl(image.path)}
                alt={image.alt}
                fill
                sizes="(min-width: 640px) 33vw, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </section>

        <div className="grid items-start gap-10 py-10 lg:grid-cols-[1fr_400px]">
          <div className="grid gap-8">
            <dl className="flex flex-wrap gap-x-10 gap-y-3 border-y border-rule py-4">
              <div>
                <dt className="t-label text-muted">Price</dt>
                <dd className="nums">
                  <Price item={item} />
                </dd>
              </div>
              {isActivity && (
                <div>
                  <dt className="t-label text-muted">Coast</dt>
                  <dd>{item.area ? coastLabel(item.area) : "TBC"}</dd>
                </div>
              )}
              <div>
                <dt className="t-label text-muted">Duration</dt>
                <dd>{item.duration ?? (showTbc ? "TBC" : "To be arranged")}</dd>
              </div>
              {(showTbc || item.max_guests) && (
                <div>
                  <dt className="t-label text-muted">Maximum guests</dt>
                  <dd>{item.max_guests ?? "TBC"}</dd>
                </div>
              )}
              <div>
                <dt className="t-label text-muted">Booking</dt>
                <dd>
                  {soon
                    ? "Coming soon"
                    : { instant: "Reserve now", request: "Request to book, confirmed by a planner", enquiry: "By enquiry" }[mode]}
                </dd>
              </div>
            </dl>
            <div className="max-w-[65ch] whitespace-pre-line">{item.description}</div>
            <div className="grid gap-6 sm:grid-cols-2">
              <List title="Included" items={item.inclusions} tbc={showTbc} />
              <List title="Not included" items={item.exclusions} tbc={showTbc} />
            </div>

            {parts.map((part) => (
              <section key={part.id} id={part.slug} aria-labelledby={`${part.slug}-h`} className="plate scroll-mt-24">
                <p className="t-kicker">Available within this experience</p>
                <h2 id={`${part.slug}-h`} className="t-h3">
                  {part.name}
                </h2>
                <p>{part.description}</p>
                <p className="t-small mt-2">Price, and whether it is included: TBC. Ask your planner.</p>
              </section>
            ))}

            {bundleHosts.length > 0 && (
              <section aria-labelledby="pair-h" className="plate">
                <p className="t-kicker">Package</p>
                <h2 id="pair-h" className="t-h3">
                  Pair it with a cruise
                </h2>
                <p>
                  {saving
                    ? `Book ${item.title} together with a cruise and save ${saving} on the two.`
                    : `${item.title} can be added to any of these cruises.`}
                </p>
                <ul className="mt-3 grid list-none gap-2 p-0">
                  {bundleHosts.map((cruise) => (
                    <li key={cruise.id}>
                      <Link href={`${itemPath(cruise)}?with=${item.slug}#reserve`} className="link inline-block py-1">
                        {cruise.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside id="reserve" aria-labelledby="reserve-h" className="plate scroll-mt-24">
            <h2 id="reserve-h" className="t-h3 text-center">
              {panelTitle}
            </h2>
            <p className="nums mb-4 text-center">
              <Price item={item} />
            </p>
            {soon ? (
              <p className="notice">This experience is coming soon and cannot be booked yet.</p>
            ) : isAirport && mode !== "enquiry" ? (
              <AirportPanel slug={item.slug} config={transportConfig()} instant={mode === "instant"} />
            ) : mode === "enquiry" ? (
              <EnquiryForm itemSlug={item.slug} withDates submitLabel="Send enquiry" />
            ) : (
              <BookingPanel
                item={{
                  slug: item.slug,
                  title: item.title,
                  type: item.type,
                  price: item.price,
                  price_unit: item.price_unit,
                  max_guests: item.max_guests,
                }}
                mode={mode}
                addOns={item.add_ons.filter((a) => a.price !== null && a.price_unit !== null)}
                packageOptions={bundleOptions.map((o) => ({
                  slug: o.slug,
                  title: o.title,
                  price: o.price,
                  price_unit: o.price_unit,
                  max_guests: o.max_guests,
                  instant: bookingMode(o, livePayments()) === "instant",
                }))}
                packageRule={rule}
                blackouts={item.blackouts}
                transport={isActivity ? transportConfig() : undefined}
                airport={airportService ? { instant: bookingMode(airportService, livePayments()) === "instant" } : null}
              />
            )}
            <div className="mt-3 grid">
              <PlannerButton message={message} />
            </div>
          </aside>
        </div>
      </div>

      <WatchSection url={item.youtube_url} title={`${item.title}: film`} />

      <section aria-labelledby="where-h" className="section bg-sand">
        <div className="wrap grid items-center gap-8 md:grid-cols-2">
          <div>
            <p className="t-kicker">Location</p>
            <h2 id="where-h" className="t-h2">
              Where
            </h2>
            <p className="mt-2">
              {item.location_name ?? (item.area ? coastLabel(item.area) : type === "activity" ? "Location TBC" : "Mauritius")}
            </p>
            <p className="t-small mt-1">The chart is simplified and not for navigation.</p>
            <a
              className="btn mt-4"
              href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(mapQuery)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in OpenStreetMap
            </a>
          </div>
          <div className="plate mx-auto w-full max-w-[480px]">
            <MauritiusMap area={item.area} />
          </div>
        </div>
      </section>

      {item.faqs.length > 0 && (
        <section aria-labelledby="faq-h" className="section">
          <div className="mx-auto max-w-[760px] px-4">
            <h2 id="faq-h" className="t-h2 text-center">
              Questions
            </h2>
            <div className="mt-6 border-t border-rule">
              {item.faqs.map((faq) => (
                <details key={faq.id} className="border-b border-rule py-3">
                  <summary className="font-semibold">{faq.question}</summary>
                  <p className="mt-2 whitespace-pre-line">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related-h" className="section-tight">
          <div className="wrap">
            <h2 id="related-h" className="t-h2 mb-6 text-center">
              You may also like
            </h2>
            <CardGrid items={related} headingLevel={3} />
          </div>
        </section>
      )}

      {/* Phones: keep Reserve within reach */}
      <div className="sticky bottom-0 z-20 flex items-center justify-between gap-3 border-t border-gold bg-paper px-4 py-2 lg:hidden">
        <span className="nums text-base">
          <Price item={item} />
        </span>
        <a href="#reserve" className="btn btn-primary">
          {panelTitle === "Request to book" ? "Request" : panelTitle}
        </a>
      </div>
    </>
  );
}
