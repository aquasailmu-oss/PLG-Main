import "server-only";
import { cache } from "react";
import { todayInMauritius } from "./dates";
import { supabaseUrl } from "./env";
import { BUNDLED_PHOTOS } from "./item-photos";
import { isWithdrawn } from "./withdrawn";
import { publicDb } from "./supabase/public";
import type { AddOn, Category, ItemCard, ItemDetail, ItemType, Offer, PackageRule } from "./types";

const CARD_SELECT = `*,
  category:categories!items_category_id_fkey (*),
  subcategory:categories!items_subcategory_id_fkey (*),
  images:item_images (id, path, alt, sort_order),
  moments:item_moments (category:categories (slug))`;

type Row = Record<string, unknown> & {
  images: ItemCard["images"];
  moments: { category: { slug: string } }[];
};

function toCard(row: Row): ItemCard {
  const bundled = (BUNDLED_PHOTOS[(row as unknown as ItemCard).slug] ?? []).map((photo, i) => ({
    id: photo.path,
    ...photo,
    sort_order: i,
  }));
  return {
    ...(row as unknown as ItemCard),
    images: row.images.length ? [...row.images].sort((a, b) => a.sort_order - b.sort_order) : bundled,
    moments: row.moments.map((m) => m.category.slug),
  };
}

/** Uploaded photos live in Supabase storage; a path starting with "/" is a file shipped with the site. */
export const imageUrl = (path: string) =>
  path.startsWith("/") ? path : `${supabaseUrl()}/storage/v1/object/public/item-images/${path}`;

export const getCategories = cache(async (): Promise<Category[]> => {
  const { data, error } = await publicDb().from("categories").select("*").order("sort_order");
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  // Sky was withdrawn. Its rows stay in the database, so it can return by removing this filter.
  const all = data as Category[];
  const hidden = new Set(all.filter((c) => c.slug === "sky").map((c) => c.id));
  return all.filter((c) => !hidden.has(c.id) && !(c.parent_id && hidden.has(c.parent_id)));
});

export const getItems = cache(async (type?: ItemType): Promise<ItemCard[]> => {
  // The explicit filter matters even with RLS: a signed-in admin would not be limited by it.
  let query = publicDb().from("items").select(CARD_SELECT).eq("is_published", true);
  if (type) query = query.eq("type", type);
  const { data, error } = await query.order("sort_order").order("title");
  if (error) throw new Error(`Could not load items: ${error.message}`);
  return (data as unknown as Row[]).map(toCard).filter((item) => !isWithdrawn(item.slug));
});

export const getItem = cache(async (type: ItemType, slug: string): Promise<ItemDetail | null> => {
  if (isWithdrawn(slug)) return null;
  const { data, error } = await publicDb()
    .from("items")
    .select(
      `${CARD_SELECT},
       faqs (id, question, answer, sort_order),
       links:item_add_ons (add_on:add_ons (*)),
       availability (date, capacity)`,
    )
    .eq("type", type)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(`Could not load item: ${error.message}`);
  if (!data) return null;
  const row = data as unknown as Row & {
    faqs: ItemDetail["faqs"];
    links: { add_on: ItemDetail["add_ons"][number] | null }[];
    availability: { date: string; capacity: number }[];
  };
  const today = todayInMauritius();
  return {
    ...toCard(row),
    faqs: [...row.faqs].sort((a, b) => a.sort_order - b.sort_order),
    // RLS returns null for unpublished add-ons.
    add_ons: row.links
      .flatMap((l) => (l.add_on?.is_published ? [l.add_on] : []))
      .sort((a, b) => a.sort_order - b.sort_order),
    blackouts: row.availability
      .filter((a) => a.capacity === 0 && a.date >= today)
      .map((a) => a.date)
      .sort(),
  };
});

export const getPackageRule = cache(async (): Promise<PackageRule | null> => {
  const { data, error } = await publicDb().from("package_rules").select("*").maybeSingle();
  if (error) throw new Error(`Could not load the package rule: ${error.message}`);
  return data as PackageRule | null;
});

/** Add-ons listed under a sub-category, with the activity each belongs to. */
export type SubcategoryLink = { addOn: AddOn; item: ItemCard };

export const getSubcategoryLinks = cache(async (): Promise<SubcategoryLink[]> => {
  const [{ data, error }, items] = await Promise.all([
    publicDb().from("add_ons").select("*, links:item_add_ons (item_id)").eq("is_published", true).not("subcategory_id", "is", null),
    getItems("activity"),
  ]);
  if (error) throw new Error(`Could not load add-ons: ${error.message}`);
  const byId = new Map(items.map((i) => [i.id, i]));
  return (data as (AddOn & { links: { item_id: string }[] })[]).flatMap((addOn) =>
    addOn.links.flatMap((l) => {
      const item = byId.get(l.item_id);
      return item ? [{ addOn, item }] : [];
    }),
  );
});

export type OfferWithItem = Offer & { item: ItemCard };

export const getOffers = cache(async (): Promise<OfferWithItem[]> => {
  const [{ data, error }, items] = await Promise.all([
    publicDb().from("offers").select("*").eq("is_published", true).order("sort_order"),
    getItems(),
  ]);
  if (error) throw new Error(`Could not load offers: ${error.message}`);
  const today = todayInMauritius();
  const byId = new Map(items.map((i) => [i.id, i]));
  return (data as Offer[]).flatMap((offer) => {
    const item = byId.get(offer.item_id);
    const current = (!offer.valid_from || offer.valid_from <= today) && (!offer.valid_to || offer.valid_to >= today);
    return item && current ? [{ ...offer, item }] : [];
  });
});
