// The itemised order: what the guest sees in the summary, pays at checkout and
// finds on the final bill. An amount of null means a planner confirms it.
import { daysBetween } from "./dates";
import { fromCents, toCents } from "./money";
import { packageSavingCents } from "./pricing";
import type { AirportChoice, TransportChoice } from "./transport/selection";
import { vehicleById } from "./transport/fleet";
import { airportPrice, resolveZone, rupees, transportPrice, type TransportQuote } from "./transport/pricing";
import type { TransportConfig } from "./transport/config";
import type { AddOn, Item, OrderLine, PackageRule } from "./types";

type Priced = Pick<Item, "slug" | "title" | "price" | "price_unit">;

export type OrderInput = {
  /** null for a transfer booked on its own */
  item: Priced | null;
  guests: number;
  date: string;
  endDate?: string | null;
  addOns?: Pick<AddOn, "slug" | "name" | "price" | "price_unit">[];
  /** the second activity of a package, with the rule that discounts the pair */
  bundle?: { item: Priced; rule: Pick<PackageRule, "discount_type" | "discount_value"> } | null;
  config?: TransportConfig;
  transport?: TransportChoice | null;
  airport?: AirportChoice | null;
};

export type Order = { lines: OrderLine[]; total: number | null; saving: number };

function itemAmount(item: Priced, guests: number, days: number): number | null {
  if (item.price === null || item.price_unit === null) return null; // TBC
  const units = item.price_unit === "per_person" ? guests : item.price_unit === "per_day" ? days : 1;
  return fromCents(toCents(item.price) * units);
}

function transportLine(config: TransportConfig, kind: "transport" | "airport", label: string, quote: TransportQuote): OrderLine {
  const note = quote.mur === null ? undefined : rupees(config, quote.mur);
  return { kind, label, amount: quote.status === "priced" ? quote.eur : null, note };
}

export function buildOrder(input: OrderInput): Order {
  const { item, guests, date, endDate, addOns = [], bundle, config, transport, airport } = input;
  const days = endDate ? daysBetween(date, endDate) + 1 : 1;
  const lines: OrderLine[] = [];
  let saving = 0;

  if (item) {
    const base = itemAmount(item, guests, days);
    lines.push({ kind: "activity", label: item.title, amount: base });
    if (bundle) {
      const second = itemAmount(bundle.item, guests, days);
      lines.push({ kind: "package", label: `Add-on activity: ${bundle.item.title}`, amount: second });
      // A saving is only ever shown on two real prices.
      if (base !== null && second !== null) saving = fromCents(packageSavingCents(toCents(base) + toCents(second), bundle.rule));
      if (saving > 0) lines.push({ kind: "saving", label: "Package saving", amount: -saving });
    }
  }
  for (const a of addOns) {
    if (a.price === null || a.price_unit === null) continue; // TBC add-ons cannot be selected
    const units = a.price_unit === "per_person" ? guests : 1;
    lines.push({ kind: "addon", label: a.name, amount: fromCents(toCents(a.price) * units) });
  }

  if (item && transport && config) {
    const pickupZone = resolveZone(config, transport.pickup.place, transport.pickup.area);
    const dropoffZone = transport.dropoff ? resolveZone(config, transport.dropoff.place, transport.dropoff.area) : undefined;
    const back = transport.dropoff ? transport.dropoff.place : transport.pickup.place;
    lines.push(
      transportLine(
        config,
        "transport",
        `Private transport${vehicleById(transport.vehicle) ? ` (${vehicleById(transport.vehicle)!.name})` : ""}: from ${transport.pickup.place}, back to ${back}`,
        transportPrice(config, { activity: item.slug, vehicle: transport.vehicle, pickupZone, dropoffZone, guests }),
      ),
    );
  }

  if (airport && config) {
    for (const [leg, direction, label] of [
      [airport.arrival, "from_airport", "arrival, airport to"],
      [airport.departure, "to_airport", "departure, to the airport from"],
    ] as const) {
      if (!leg) continue;
      const zone = resolveZone(config, leg.place, leg.area);
      lines.push(
        transportLine(
          config,
          "airport",
          `Airport transfer${vehicleById(airport.vehicle) ? ` (${vehicleById(airport.vehicle)!.name})` : ""}: ${label} ${leg.place}`,
          airportPrice(config, { direction, vehicle: airport.vehicle, zone, guests: airport.guests }),
        ),
      );
    }
  }

  const complete = lines.length > 0 && lines.every((l) => l.amount !== null);
  const total = complete ? fromCents(lines.reduce((sum, l) => sum + toCents(l.amount!), 0)) : null;
  return { lines, total, saving };
}

/** What to print where an amount would go. */
export const missingAmount = (line: Pick<OrderLine, "kind">) =>
  line.kind === "transport" || line.kind === "airport" ? "Price to be confirmed by a planner" : "Price TBC";
