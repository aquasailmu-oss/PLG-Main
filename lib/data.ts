import "server-only";
import { cache } from "react";
import { todayInMauritius } from "./dates";
import { supabaseUrl } from "./env";
import { publicDb } from "./supabase/public";
import type { Category, ItemCard, ItemDetail, ItemType, Offer } from "./types";

const CARD_SELECT = `*,
  category:categories!items_category_id_fkey (*),
  images:item_images (id, path, alt, sort_order),
  moments:item_moments (category:categories (slug))`;

type Row = Record<string, unknown> & {
  images: ItemCard["images"];
  moments: { category: { slug: string } }[];
};

function toCard(row: Row): ItemCard {
  return {
    ...(row as unknown as ItemCard),
    images: [...row.images].sort((a, b) => a.sort_order - b.sort_order),
    moments: row.moments.map((m) => m.category.slug),
  };
}

export const imageUrl = (path: string) => `${supabaseUrl()}/storage/v1/object/public/item-images/${path}`;

export const getCategories = cache(async (): Promise<Category[]> => {
  const { data, error } = await publicDb().from("categories").select("*").order("sort_order");
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return data as Category[];
});

export const getItems = cache(async (type?: ItemType): Promise<ItemCard[]> => {
  // The explicit filter matters even with RLS: a signed-in admin would not be limited by it.
  let query = publicDb().from("items").select(CARD_SELECT).eq("is_published", true);
  if (type) query = query.eq("type", type);
  const { data, error } = await query.order("sort_order").order("title");
  if (error) throw new Error(`Could not load items: ${error.message}`);
  return (data as unknown as Row[]).map(toCard);
});

export const getItem = cache(async (type: ItemType, slug: string): Promise<ItemDetail | null> => {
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
