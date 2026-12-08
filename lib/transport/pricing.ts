// Pure transport pricing. No guessing: if anything needed is missing, the answer
// is "confirm" and a planner prices it.
import { fromCents, toCents } from "@/lib/money";
import type { TransportConfig } from "./config";

export type TransportQuote =
  | { status: "priced"; mur: number; eur: number }
  /** mur is set when only the euro rate is missing */
  | { status: "confirm"; mur: number | null };

const CONFIRM: TransportQuote = { status: "confirm", mur: null };

const norm = (v: string) => v.trim().toLocaleLowerCase("en");

/** A listed hotel wins; then a known area or coast name; then the area the guest picked. */
export function resolveZone(config: TransportConfig, place: string, pickedZone?: string | null): string | null {
  const typed = norm(place);
  const hotel = Object.entries(config.hotels).find(([name]) => norm(name) === typed);
  if (hotel) return hotel[1];
  const named = config.zones.find((z) => norm(z.name) === typed || z.areas.some((a) => norm(a) === typed));
  if (named) return named.id;
  return config.zones.some((z) => z.id === pickedZone) ? (pickedZone as string) : null;
}

function total(
  config: TransportConfig,
  price: number | null | undefined,
  basis: "per_vehicle" | "per_person" | null | undefined,
  guests: number,
): TransportQuote {
  if (price == null || !basis) return CONFIRM;
  if (basis === "per_vehicle" && !config.guestsPerVehicle) return CONFIRM;
  const units = basis === "per_person" ? guests : Math.ceil(guests / config.guestsPerVehicle!);
  const mur = fromCents(toCents(price) * units);
  const rate = config.exchangeRates.EUR;
  if (!rate) return { status: "confirm", mur };
  return { status: "priced", mur, eur: fromCents(Math.round((mur / rate) * 100)) };
}

/**
 * Collection, journey to the activity start and back.
 * dropoffZone: leave out when it is the same as the pickup; null when unknown.
 */
export function transportPrice(
  config: TransportConfig,
  input: { activity: string; pickupZone: string | null; dropoffZone?: string | null; guests: number },
): TransportQuote {
  const { activity, pickupZone, dropoffZone, guests } = input;
  if (!pickupZone) return CONFIRM;
  // No price rule has been supplied for returning somewhere else.
  if (dropoffZone !== undefined && dropoffZone !== pickupZone) return CONFIRM;
  const entry = config.activities[activity];
  return total(config, entry?.prices[pickupZone], entry?.basis, guests);
}

export function airportPrice(
  config: TransportConfig,
  input: { direction: "from_airport" | "to_airport"; zone: string | null; guests: number },
): TransportQuote {
  if (!input.zone) return CONFIRM;
  const table = input.direction === "from_airport" ? config.airport.fromAirport : config.airport.toAirport;
  return total(config, table[input.zone], config.airport.basis, input.guests);
}

/** "Rs 1,500 (about £24, $30)" - rupees, with the other currencies for information. */
export function rupees(config: TransportConfig, mur: number): string {
  const base = `Rs ${mur.toLocaleString("en-GB")}`;
  const others = (["GBP", "USD"] as const).flatMap((code) => {
    const rate = config.exchangeRates[code];
    return rate
      ? [new Intl.NumberFormat("en-GB", { style: "currency", currency: code }).format(mur / rate)]
      : [];
  });
  return others.length ? `${base} (about ${others.join(", ")})` : base;
}
