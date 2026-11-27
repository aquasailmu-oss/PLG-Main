import type { MetadataRoute } from "next";
import { getItems } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { itemPath } from "@/lib/paths";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages = ["", "/activities", "/services", "/stays", "/transport", "/offers", "/about", "/contact"];
  const items = await getItems();
  return [
    ...pages.map((p) => ({ url: `${base}${p}` })),
    // Sample content is noindex, so it is not advertised either.
    ...items.filter((i) => !i.is_placeholder).map((i) => ({ url: `${base}${itemPath(i)}`, lastModified: i.updated_at })),
  ];
}
