import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid } from "@/components/cards/ItemCardView";
import { PageHero } from "@/components/layout/PageHero";
import { getCategories, getItems } from "@/lib/data";

export const metadata: Metadata = {
  title: "Activities",
  description: "Every PrimaLuxGo activity in Mauritius: Ocean, Island and Sky.",
  alternates: { canonical: "/activities" },
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function Activities({ searchParams }: PageProps<"/activities">) {
  const params = await searchParams;
  const [categories, activities] = await Promise.all([getCategories(), getItems("activity")]);
  const collections = categories.filter((c) => c.kind === "collection");
  const moments = categories.filter((c) => c.kind === "moment");
  const collection = collections.find((c) => c.slug === one(params.category));
  const moment = collection ? undefined : moments.find((c) => c.slug === one(params.moment));
  const shown = activities.filter(
    (a) => (!collection || a.category.slug === collection.slug) && (!moment || a.moments.includes(moment.slug)),
  );
  const active = collection ?? moment;

  const chip = (href: string, label: string, current: boolean) => (
    <li key={href}>
      <Link href={href} aria-current={current ? "page" : undefined} className={`btn ${current ? "btn-primary" : ""}`} scroll={false}>
        {label}
      </Link>
    </li>
  );

  return (
    <>
      <PageHero
        kicker={moment ? "Signature Moments" : "Activities"}
        title={active?.name ?? "Explore the island"}
        intro={active?.description ?? "Every activity across Ocean, Island and Sky."}
      />
      <div className="wrap pb-16">
        <nav aria-label="Filter activities by collection">
          <ul className="flex list-none flex-wrap justify-center gap-2 p-0">
            {chip("/activities", "All", !active)}
            {collections.map((c) => chip(`/activities?category=${c.slug}`, c.name, c === collection))}
          </ul>
        </nav>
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
        <p className="t-small my-4 text-center" role="status">
          {shown.length} {shown.length === 1 ? "activity" : "activities"}
        </p>
        <CardGrid items={shown} />
        <aside className="plate mt-12 text-center">
          <p>Looking for a guide, a chauffeur or a concierge?</p>
          <Link href="/services" className="btn mt-3">
            See all services
          </Link>
        </aside>
      </div>
    </>
  );
}
