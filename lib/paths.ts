import type { ItemType } from "./types";

export const SECTION_PATH: Record<ItemType, string> = {
  activity: "/activities",
  service: "/services",
  stay: "/stays",
  vehicle: "/transport",
};

export const itemPath = (item: { type: ItemType; slug: string }) => `${SECTION_PATH[item.type]}/${item.slug}`;
