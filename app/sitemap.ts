import type { MetadataRoute } from "next";
import { getItems } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { itemPath } from "@/lib/paths";
import { tbcFields } from "@/lib/tbc";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages = ["", "/activities", "/stays", "/transport", "/offers", "/about", "/contact", "/faq"];
  const items = await getItems("activity");
  return [
    ...pages.map((p) => ({ url: `${base}${p}` })),
    // Sample and unfinished (TBC) pages are noindex, so they are not advertised either.
    ...items.filter((i) => !i.is_placeholder && tbcFields(i).length === 0).map((i) => ({ url: `${base}${itemPath(i)}`, lastModified: i.updated_at })),
  ];
}
