import "server-only";
import { bookingMode, type BookingMode } from "@/lib/booking-mode";
import { todayInMauritius } from "@/lib/dates";
import { livePayments } from "@/lib/payments";
import { depositPlan, quote, type PaymentPlan, type Quote } from "@/lib/pricing";
import { adminDb } from "@/lib/supabase/admin";
import type { AddOn, Item, PackageRule } from "@/lib/types";
import type { Selection } from "@/lib/validation";

export type PricedSelection = {
  item: Item;
  mode: Exclude<BookingMode, "enquiry">;
  addOns: AddOn[];
  quote: Quote | null;
  /** null for requests: a planner confirms the price first */
  plan: PaymentPlan | null;
  vehicle: Item | null;
  /** the second activity, when booked as a package */
  bundled: Item | null;
};

export type Priced = { ok: true; value: PricedSelection } | { ok: false; message: string };

/** Turns a guest's choices into prices, using only values from the database. */
export async function priceSelection(selection: Selection): Promise<Priced> {
  const db = adminDb();
  const { data, error } = await db
    .from("items")
    .select("*, category:categories!items_category_id_fkey (status), links:item_add_ons (add_on:add_ons (*))")
    .eq("slug", selection.item)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return { ok: false, message: "This experience is no longer available." };
  const { links, category, ...item } = data as unknown as Item & {
    category: { status: string };
    links: { add_on: AddOn }[];
  };
  if (item.status !== "live" || category.status !== "live") return { ok: false, message: "This is coming soon." };

  const mode = bookingMode(item, livePayments());
  if (mode === "enquiry") return { ok: false, message: "This one is arranged by enquiry. Please use the enquiry form." };
  if (item.max_guests && selection.guests > item.max_guests) {
    return { ok: false, message: `This takes up to ${item.max_guests} guests.` };
  }

  const available = links.map((l) => l.add_on).filter((a) => a.is_published && a.price !== null && a.price_unit !== null);
  const addOns = available.filter((a) => selection.addons.includes(a.slug));
  if (addOns.length !== selection.addons.length) {
    return { ok: false, message: "One of the add-ons is no longer available. Please choose again." };
  }

  // Day-priced items and vehicles can run over several dates.
  const endDate = item.price_unit === "per_day" || item.type === "vehicle" ? selection.endDate : undefined;
  const { data: open, error: capacityError } = await db.rpc("has_capacity", {
    p_item_id: item.id,
    p_from: selection.date,
    p_to: endDate ?? selection.date,
    p_guests: selection.guests,
  });
  if (capacityError) throw new Error(capacityError.message);
  if (!open) return { ok: false, message: "That date is not available. Please choose another, or speak to a planner." };

  let vehicle: Item | null = null;
  if (selection.vehicle) {
    if (item.type !== "activity") return { ok: false, message: "A vehicle can only be added to an activity." };
    const found = await db
      .from("items")
      .select("*")
      .eq("slug", selection.vehicle)
      .eq("type", "vehicle")
      .eq("is_published", true)
      .maybeSingle();
    if (found.error) throw new Error(found.error.message);
    vehicle = found.data as Item | null;
    if (!vehicle) return { ok: false, message: "That vehicle is no longer available." };
    if (vehicle.max_guests && selection.guests > vehicle.max_guests) {
      return { ok: false, message: `The ${vehicle.title} takes up to ${vehicle.max_guests} guests.` };
    }
  }

  // The package: a second activity from the paired sub-category, checked here, not in the browser.
  let bundled: Item | null = null;
  let rule: PackageRule | null = null;
  if (selection.package) {
    const [second, rules] = await Promise.all([
      db.from("items").select("*").eq("slug", selection.package).eq("is_published", true).eq("status", "live").maybeSingle(),
      db.from("package_rules").select("*").maybeSingle(),
    ]);
    if (second.error) throw new Error(second.error.message);
    if (rules.error) throw new Error(rules.error.message);
    bundled = second.data as Item | null;
    rule = rules.data as PackageRule | null;
    if (!bundled || !rule || item.subcategory_id !== rule.host_subcategory_id || bundled.subcategory_id !== rule.addon_subcategory_id) {
      return { ok: false, message: "That package is not available. Please choose again." };
    }
    if (bundled.max_guests && selection.guests > bundled.max_guests) {
      return { ok: false, message: `${bundled.title} takes up to ${bundled.max_guests} guests.` };
    }
    const second_open = await db.rpc("has_capacity", {
      p_item_id: bundled.id,
      p_from: selection.date,
      p_to: selection.date,
      p_guests: selection.guests,
    });
    if (second_open.error) throw new Error(second_open.error.message);
    if (!second_open.data) return { ok: false, message: `${bundled.title} is not available on that date.` };
  }

  const priced = quote({
    item,
    guests: selection.guests,
    date: selection.date,
    endDate,
    addOns,
    bundle: bundled && rule ? { item: bundled, rule } : null,
  });
  // A package is paid online only if BOTH activities are instant book.
  const bothInstant = mode === "instant" && (!bundled || bookingMode(bundled, livePayments()) === "instant");
  const plan = bothInstant && priced && priced.total > 0 ? depositPlan(priced.total, selection.date, todayInMauritius()) : null;
  // A free or unpriced selection cannot be paid online.
  const effectiveMode = plan ? "instant" : "request";

  return { ok: true, value: { item, mode: effectiveMode, addOns, quote: priced, plan, vehicle, bundled } };
}
