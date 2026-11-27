import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MauritiusMap, AREAS } from "@/components/art/MauritiusMap";
import { BookingPanel } from "@/components/booking/BookingPanel";
import { EnquiryForm } from "@/components/booking/EnquiryForm";
import { CardGrid, itemFacts } from "@/components/cards/ItemCardView";
import { ItemVisual } from "@/components/cards/ItemVisual";
import { JsonLd } from "@/components/JsonLd";
import { WatchSection } from "@/components/media/WatchSection";
import { PlannerButton } from "@/components/PlannerButton";
import { Price } from "@/components/Price";
import { bookingMode } from "@/lib/booking-mode";
import { getItem, getItems, imageUrl } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { livePayments } from "@/lib/payments";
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
    // Sample content stays out of search engines.
    robots: item.is_placeholder ? { index: false, follow: true } : undefined,
  };
}

function structuredData(item: ItemDetail): Record<string, unknown> {
  const url = `${siteUrl()}${itemPath(item)}`;
  // A price is published as an offer only when it is real.
  const offer =
    item.price !== null && !item.is_placeholder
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

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h2 className="t-label">{title}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-gold">
        {items.map((line) => (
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
  const [vehicles, stays, siblings] = await Promise.all([
    type === "activity" ? getItems("vehicle") : [],
    type === "activity" ? getItems("stay") : [],
    getItems(type),
  ]);
  const related = siblings.filter((s) => s.id !== item.id && s.category_id === item.category_id).slice(0, 3);
  const area = item.area ? AREAS[item.area] : undefined;
  const mapQuery = item.location_name ? `${item.location_name}, Mauritius` : "Mauritius";
  const message = `Hello, I would like to ask about ${item.title}.`;
  const panelTitle = { instant: "Reserve", request: "Request to book", enquiry: "Enquire" }[mode];
  const facts = itemFacts(item);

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
          <p className="t-kicker">{item.category.name}</p>
          <h1 className="t-h1">{item.title}</h1>
          <p className="mx-auto mt-2 max-w-[60ch]">{item.summary}</p>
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
              <div>
                <dt className="t-label text-muted">Duration</dt>
                <dd>{item.duration ?? "To be arranged"}</dd>
              </div>
              {facts.length > 0 && item.max_guests && (
                <div>
                  <dt className="t-label text-muted">Guests</dt>
                  <dd>Up to {item.max_guests}</dd>
                </div>
              )}
              <div>
                <dt className="t-label text-muted">Booking</dt>
                <dd>{{ instant: "Pay online", request: "Planner confirms first", enquiry: "By enquiry" }[mode]}</dd>
              </div>
            </dl>
            <div className="max-w-[65ch] whitespace-pre-line">{item.description}</div>
            <div className="grid gap-6 sm:grid-cols-2">
              <List title="Included" items={item.inclusions} />
              <List title="Not included" items={item.exclusions} />
            </div>
          </div>

          <aside id="reserve" aria-labelledby="reserve-h" className="plate scroll-mt-24">
            <h2 id="reserve-h" className="t-h3 text-center">
              {panelTitle}
            </h2>
            <p className="nums mb-4 text-center">
              <Price item={item} />
            </p>
            {mode === "enquiry" ? (
              <EnquiryForm itemSlug={item.slug} withDates submitLabel="Send enquiry" />
            ) : (
              <BookingPanel
                item={{
                  slug: item.slug,
                  type: item.type,
                  price: item.price,
                  price_unit: item.price_unit,
                  max_guests: item.max_guests,
                }}
                mode={mode}
                addOns={item.add_ons}
                blackouts={item.blackouts}
                vehicles={vehicles.map((v) => ({
                  slug: v.slug,
                  title: v.title,
                  seats: v.max_guests,
                  price: v.price,
                  price_unit: v.price_unit,
                }))}
                stays={stays.map((s) => s.title)}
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
            <p className="mt-2">{item.location_name ?? area?.label ?? "Mauritius"}</p>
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
