import "server-only";
import { bookingMode, type BookingMode } from "@/lib/booking-mode";
import { todayInMauritius } from "@/lib/dates";
import { buildOrder, type Order } from "@/lib/order";
import { livePayments } from "@/lib/payments";
import { depositPlan, type PaymentPlan } from "@/lib/pricing";
import { adminDb } from "@/lib/supabase/admin";
import { AIRPORT_SLUG } from "@/lib/transport/config";
import { transportConfig } from "@/lib/transport/load";
import type { AddOn, Item, PackageRule } from "@/lib/types";
import type { Selection } from "@/lib/validation";
import { isWithdrawn } from "@/lib/withdrawn";

export type PricedSelection = {
  item: Item;
  mode: Exclude<BookingMode, "enquiry">;
  order: Order;
  /** The deposit (or full amount) due now. null while any line is still to be confirmed. */
  plan: PaymentPlan | null;
  /** true when a planner must still confirm the date after the deposit is paid */
  confirmFirst: boolean;
  /** the second activity, when booked as a package */
  bundled: Item | null;
};

export type Priced = { ok: true; value: PricedSelection } | { ok: false; message: string };

/** Turns a guest's choices into an order, using only database values and the price file. */
export async function priceSelection(selection: Selection): Promise<Priced> {
  const db = adminDb();
  const { data, error } = await db
    .from("items")
    .select("*, category:categories!items_category_id_fkey (status), links:item_add_ons (add_on:add_ons (*))")
    .eq("slug", selection.item)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || isWithdrawn(selection.item) || isWithdrawn(selection.package ?? "")) {
    return { ok: false, message: "This experience is no longer available." };
  }
  const { links, category, ...item } = data as unknown as Item & {
    category: { status: string };
    links: { add_on: AddOn }[];
  };
  if (item.status !== "live" || category.status !== "live") return { ok: false, message: "This is coming soon." };

  const live = livePayments();
  const mode = bookingMode(item, live);
  if (mode === "enquiry") return { ok: false, message: "This one is arranged by enquiry. Please use the enquiry form." };
  if (item.max_guests && selection.guests > item.max_guests) {
    return { ok: false, message: `This takes up to ${item.max_guests} guests.` };
  }

  const available = links.map((l) => l.add_on).filter((a) => a.is_published && a.price !== null && a.price_unit !== null);
  const addOns = available.filter((a) => selection.addons.includes(a.slug));
  if (addOns.length !== selection.addons.length) {
    return { ok: false, message: "One of the add-ons is no longer available. Please choose again." };
  }

  // Day-priced items can run over several dates.
  const endDate = item.price_unit === "per_day" ? selection.endDate : undefined;
  const hasRoom = async (itemId: string) => {
    const result = await db.rpc("has_capacity", {
      p_item_id: itemId,
      p_from: selection.date,
      p_to: endDate ?? selection.date,
      p_guests: selection.guests,
    });
    if (result.error) throw new Error(result.error.message);
    return Boolean(result.data);
  };
  if (!(await hasRoom(item.id))) {
    return { ok: false, message: "That date is not available. Please choose another, or speak to a planner." };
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
    if (!(await hasRoom(bundled.id))) return { ok: false, message: `${bundled.title} is not available on that date.` };
  }

  // Private transport goes with activities. A transfer is the airport service itself.
  const own = item.slug === AIRPORT_SLUG;
  if (selection.transport && item.type !== "activity") {
    return { ok: false, message: "Private transport is added to an activity." };
  }

  // An airport transfer added to an activity keeps the booking mode of the transfer service.
  let airportInstant = true;
  if (selection.airport && !own) {
    const service = await db.from("items").select("*").eq("slug", AIRPORT_SLUG).eq("is_published", true).maybeSingle();
    if (service.error) throw new Error(service.error.message);
    if (!service.data) return { ok: false, message: "Airport transfers are not available just now." };
    airportInstant = bookingMode(service.data as Item, live) === "instant";
  }

  const order = buildOrder({
    item: own ? null : item,
    guests: selection.guests,
    date: selection.date,
    endDate,
    addOns,
    bundle: bundled && rule ? { item: bundled, rule } : null,
    config: transportConfig(),
    transport: selection.transport,
    airport: selection.airport,
  });

  // Online payment needs every part to be instant book and every line priced.
  // The transfer service has no price of its own, so its mode is read from the switch.
  const mainInstant = own ? item.request_only === false : mode === "instant";
  const instant = mainInstant && airportInstant && (!bundled || bookingMode(bundled, live) === "instant");
  // Every activity takes the deposit up front once its whole order is priced. When any part is a
  // request, a planner confirms the date afterwards and the deposit is refunded if they cannot.
  const plan =
    item.type === "activity" && order.total !== null && order.total > 0 ? depositPlan(order.total, selection.date, todayInMauritius()) : null;

  return { ok: true, value: { item, mode: plan ? "instant" : "request", order, plan, bundled, confirmFirst: !instant } };
}
