import type { Metadata } from "next";
import Link from "next/link";
import { BackToCollections } from "@/components/design/BackToCollections";
import { CollectionScene } from "@/components/design/CollectionScene";
import { DoorLanding } from "@/components/design/DoorLanding";
import { CardGrid } from "@/components/cards/ItemCardView";
import { ComingSoon } from "@/components/cards/ComingSoon";
import { PageHero } from "@/components/layout/PageHero";
import { getCategories, getItems, getSubcategoryLinks } from "@/lib/data";
import { itemPath } from "@/lib/paths";

export const metadata: Metadata = {
  title: "Activities",
  description: "PrimaLuxGo activities in Mauritius: Ocean and Island, with Sky coming soon.",
  alternates: { canonical: "/activities" },
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function Activities({ searchParams }: PageProps<"/activities">) {
  const params = await searchParams;
  const [categories, activities, links] = await Promise.all([getCategories(), getItems("activity"), getSubcategoryLinks()]);
  const collections = categories.filter((c) => c.kind === "collection");
  // Occasions appear only once activities have been assigned to them.
  const moments = categories.filter((c) => c.kind === "moment" && activities.some((a) => a.moments.includes(c.slug)));
  const collection = collections.find((c) => c.slug === one(params.category));
  const moment = collection ? undefined : moments.find((c) => c.slug === one(params.moment));

  // In a live collection, a sub-category shows only if something is in it.
  const subcategories = categories.filter(
    (c) =>
      collection &&
      c.parent_id === collection.id &&
      (collection.status === "coming_soon" ||
        activities.some((a) => a.subcategory_id === c.id) ||
        links.some((l) => l.addOn.subcategory_id === c.id)),
  );
  const subcategory = subcategories.find((c) => c.slug === one(params.sub));

  const shown = activities.filter(
    (a) =>
      (!collection || a.category.slug === collection.slug) &&
      (!subcategory || a.subcategory_id === subcategory.id) &&
      (!moment || a.moments.includes(moment.slug)),
  );
  const partsOfOthers = subcategory ? links.filter((l) => l.addOn.subcategory_id === subcategory.id) : [];
  const active = collection ?? moment;
  const soon = collection?.status === "coming_soon";

  const chip = (href: string, label: string, current: boolean) => (
    <li key={href}>
      <Link href={href} aria-current={current ? "page" : undefined} className={`btn ${current ? "btn-primary" : ""}`} scroll={false}>
        {label}
      </Link>
    </li>
  );

  return (
    <>
      <DoorLanding />
      {collection && <CollectionScene slug={collection.slug} />}
      {collection && (
        <p className="wrap pt-4 text-center">
          <BackToCollections className="t-label border-b border-gold pb-1 hover:text-reef" />
        </p>
      )}
      <PageHero
        kicker={moment ? "Signature Moments" : "Activities"}
        title={active?.name ?? "Explore the island"}
        intro={active?.description ?? "Ocean and Island activities. Sky is coming soon."}
      />
      <div className="wrap pb-16" data-door-stagger>
        <nav aria-label="Filter activities by collection">
          <ul className="flex list-none flex-wrap justify-center gap-2 p-0">
            {chip("/activities", "All", !active)}
            {collections.map((c) => chip(`/activities?category=${c.slug}`, c.name, c === collection))}
          </ul>
        </nav>

        {collection && !soon && subcategories.length > 0 && (
          <nav aria-label={`${collection.name} sub-categories`} className="mt-3">
            <ul className="flex list-none flex-wrap justify-center gap-2 p-0">
              {chip(`/activities?category=${collection.slug}`, `All ${collection.name}`, !subcategory)}
              {subcategories.map((c) =>
                chip(`/activities?category=${collection.slug}&sub=${c.slug}`, c.name, c === subcategory),
              )}
            </ul>
          </nav>
        )}

        {moments.length > 0 && (
          <nav aria-label="Filter activities by occasion" className="mt-3">
            <ul className="flex list-none flex-wrap justify-center gap-4 p-0">
              {moments.map((m) => (
                <li key={m.slug}>
                  <Link
                    href={`/activities?moment=${m.slug}`}
                    aria-current={m === moment ? "page" : undefined}
                    className="link inline-block py-2 aria-[current=page]:font-semibold"
                    scroll={false}
                  >
                    {m.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {soon ? (
          <ComingSoon name={collection.name} subcategories={subcategories.map((c) => c.name)} />
        ) : (
          <>
            <p className="t-small my-4 text-center" role="status">
              {partsOfOthers.length > 0 && shown.length === 0
                ? "Available as part of another activity"
                : `${shown.length} ${shown.length === 1 ? "activity" : "activities"}`}
            </p>
            {partsOfOthers.length > 0 && (
              <ul className="mx-auto grid max-w-[640px] list-none gap-6 p-0">
                {partsOfOthers.map(({ addOn, item }) => (
                  <li key={addOn.id} className="plate grid gap-3 text-center">
                    <p className="t-kicker">Part of the {item.title}</p>
                    <h2 className="t-h3">{addOn.name}</h2>
                    <p>{addOn.description}</p>
                    <Link href={`${itemPath(item)}#${addOn.slug}`} className="btn justify-self-center">
                      See the tour
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {(shown.length > 0 || partsOfOthers.length === 0) && <CardGrid items={shown} />}
          </>
        )}

        <aside className="plate mt-12 text-center">
          <p>Need to get there? Add private transport to any activity, or book an airport transfer.</p>
          <Link href="/transport" className="btn mt-3">
            See transport
          </Link>
        </aside>
      </div>
    </>
  );
}
