import type { ItemType } from "./types";

/** Only activities have a page each. The airport transfer is booked on the Transport page. */
export function itemPath(item: { type: ItemType; slug: string }): string {
  if (item.type === "activity") return `/activities/${item.slug}`;
  if (item.type === "stay") return "/stays";
  return "/transport";
}
