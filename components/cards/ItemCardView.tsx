import Link from "next/link";
import { bookingMode } from "@/lib/booking-mode";
import { livePayments } from "@/lib/payments";
import { itemPath } from "@/lib/paths";
import type { ItemCard } from "@/lib/types";
import { Price } from "../Price";
import { ItemVisual } from "./ItemVisual";

export function itemFacts(item: ItemCard): string[] {
  const facts: string[] = [];
  if (item.duration) facts.push(item.duration);
  if (item.max_guests) facts.push(`Up to ${item.max_guests} guests`);
  return facts;
}

function action(item: ItemCard): { label: string; href: string } {
  const path = itemPath(item);
  const reserve = `${path}?book=1#reserve`;
  if (item.type === "stay") return { label: "Enquire", href: reserve };
  if (item.type === "vehicle") return { label: "Choose vehicle", href: reserve };
  const mode = bookingMode(item, livePayments());
  if (item.type === "service") {
    return { label: { instant: "Book", request: "Request", enquiry: "Enquire" }[mode], href: reserve };
  }
  return { label: "Book now", href: reserve };
}

export function ItemCardView({ item, headingLevel = 2 }: { item: ItemCard; headingLevel?: 2 | 3 }) {
  const href = itemPath(item);
  const { label, href: actionHref } = action(item);
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const kicker = item.type === "activity" ? item.category.name : (item.location_name ?? item.category.name);
  return (
    <article className="card">
      {/* The title link below is the keyboard route; this one is for pointers. */}
      <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block aspect-[4/3] overflow-hidden">
        <ItemVisual item={item} sizes="(min-width: 1100px) 380px, (min-width: 640px) 50vw, 100vw" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="t-kicker">{kicker}</p>
        <Heading className="t-h3">
          <Link href={href}>{item.title}</Link>
        </Heading>
        <p>{item.summary}</p>
        {itemFacts(item).length > 0 && <p className="t-label text-muted">{itemFacts(item).join(" · ")}</p>}
        <p className="nums text-lg">
          <Price item={item} />
        </p>
        {item.is_placeholder && (
          <p>
            <span className="badge">Sample content</span>
          </p>
        )}
        <div className="mt-auto flex flex-wrap gap-3 pt-3">
          <Link href={href} className="btn" aria-label={`Discover ${item.title}`}>
            Discover
          </Link>
          <Link href={actionHref} className="btn btn-primary" aria-label={`${label}: ${item.title}`}>
            {label}
          </Link>
        </div>
      </div>
    </article>
  );
}

export function CardGrid({ items, headingLevel }: { items: ItemCard[]; headingLevel?: 2 | 3 }) {
  if (items.length === 0) return <p className="notice">Nothing to show here yet. Speak to a planner and we will arrange it.</p>;
  return (
    <ul className="grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.id} className="grid">
          <ItemCardView item={item} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}
