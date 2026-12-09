// Pure transport pricing. No guessing: if anything needed is missing, the answer
// is "confirm" and a planner prices it.
import { fromCents } from "@/lib/money";
import type { TransportConfig } from "./config";
import { fitsParty, type VehicleId } from "./fleet";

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

/** Prices are per vehicle. A party the chosen vehicle cannot take goes to a planner. */
function total(config: TransportConfig, mur: number | null | undefined, vehicle: VehicleId | "" | null, guests: number): TransportQuote {
  if (!vehicle || !fitsParty(vehicle, guests) || mur == null) return CONFIRM;
  const rate = config.exchangeRates.EUR;
  if (!rate) return { status: "confirm", mur };
  return { status: "priced", mur, eur: fromCents(Math.round((mur / rate) * 100)) };
}

/**
 * Collection, journey to the activity start and back, in one vehicle.
 * dropoffZone: leave out when it is the same as the pickup; null when unknown.
 */
export function transportPrice(
  config: TransportConfig,
  input: {
    activity: string;
    vehicle: VehicleId | "" | null;
    pickupZone: string | null;
    dropoffZone?: string | null;
    guests: number;
  },
): TransportQuote {
  const { activity, vehicle, pickupZone, dropoffZone, guests } = input;
  if (!pickupZone || !vehicle) return CONFIRM;
  // No price rule has been supplied for returning somewhere else.
  if (dropoffZone !== undefined && dropoffZone !== pickupZone) return CONFIRM;
  return total(config, config.activities[activity]?.[vehicle]?.[pickupZone], vehicle, guests);
}

export function airportPrice(
  config: TransportConfig,
  input: { direction: "from_airport" | "to_airport"; vehicle: VehicleId | "" | null; zone: string | null; guests: number },
): TransportQuote {
  const { direction, vehicle, zone, guests } = input;
  if (!zone || !vehicle) return CONFIRM;
  const table = direction === "from_airport" ? config.airport.fromAirport : config.airport.toAirport;
  return total(config, table[vehicle]?.[zone], vehicle, guests);
}

/** "Rs 1,500 (about £24, $30)" - rupees, with the other currencies for information. */
export function rupees(config: TransportConfig, mur: number): string {
  const base = `Rs ${mur.toLocaleString("en-GB")}`;
  const others = (["GBP", "USD"] as const).flatMap((code) => {
    const rate = config.exchangeRates[code];
    return rate ? [new Intl.NumberFormat("en-GB", { style: "currency", currency: code }).format(mur / rate)] : [];
  });
  return others.length ? `${base} (about ${others.join(", ")})` : base;
}
