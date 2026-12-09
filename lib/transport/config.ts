// Types and shape checks for data/transport.json, the only place transport prices live.
import { z } from "zod";
import { VEHICLE_IDS } from "./fleet";

const price = z.number().positive().nullable(); // null = TBC
const zonePrices = z.record(z.string(), price);
// A price for each of the two vehicles, by pickup zone.
const byVehicle = z.object(Object.fromEntries(VEHICLE_IDS.map((id) => [id, zonePrices])) as Record<(typeof VEHICLE_IDS)[number], typeof zonePrices>).strict();

export const transportSchema = z
  .object({
    currency: z.literal("MUR"),
    exchangeRates: z.object({ EUR: price, GBP: price, USD: price }),
    zones: z.array(z.object({ id: z.string(), name: z.string(), areas: z.array(z.string()) })).min(1),
    hotels: z.record(z.string(), z.string()),
    activities: z.record(z.string(), byVehicle),
    airport: z.object({ fromAirport: byVehicle, toAirport: byVehicle }),
  })
  .superRefine((config, ctx) => {
    // A mistyped zone id would silently leave a journey unpriced.
    const ids = new Set(config.zones.map((zone) => zone.id));
    const check = (keys: string[], where: string) => {
      for (const key of keys) if (!ids.has(key)) ctx.addIssue({ code: "custom", message: `Unknown zone "${key}" in ${where}` });
    };
    check(Object.values(config.hotels), "hotels");
    for (const [name, activity] of Object.entries(config.activities)) {
      for (const prices of Object.values(activity)) check(Object.keys(prices), name);
    }
    for (const table of [config.airport.fromAirport, config.airport.toAirport]) {
      for (const prices of Object.values(table)) check(Object.keys(prices), "airport");
    }
  });

export type TransportConfig = z.infer<typeof transportSchema>;

export const AIRPORT_SLUG = "airport-transfers";
export const AIRPORT_NAME = "Sir Seewoosagur Ramgoolam International Airport";
export const TO_CONFIRM = "Price to be confirmed by a planner";
