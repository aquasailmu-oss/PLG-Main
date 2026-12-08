// Types and shape checks for data/transport.json, the only place transport prices live.
import { z } from "zod";

const price = z.number().positive().nullable(); // null = TBC
const zonePrices = z.record(z.string(), price);
const basis = z.enum(["per_vehicle", "per_person"]).nullable();

export const transportSchema = z
  .object({
    currency: z.literal("MUR"),
    exchangeRates: z.object({ EUR: price, GBP: price, USD: price }),
    guestsPerVehicle: z.number().int().positive().nullable(),
    zones: z.array(z.object({ id: z.string(), name: z.string(), areas: z.array(z.string()) })).min(1),
    hotels: z.record(z.string(), z.string()),
    activities: z.record(z.string(), z.object({ basis, prices: zonePrices })),
    airport: z.object({ basis, fromAirport: zonePrices, toAirport: zonePrices }),
  })
  .superRefine((config, ctx) => {
    // A mistyped zone id would silently leave a journey unpriced.
    const ids = new Set(config.zones.map((zone) => zone.id));
    const check = (keys: string[], where: string) => {
      for (const key of keys) if (!ids.has(key)) ctx.addIssue({ code: "custom", message: `Unknown zone "${key}" in ${where}` });
    };
    check(Object.values(config.hotels), "hotels");
    for (const [name, activity] of Object.entries(config.activities)) check(Object.keys(activity.prices), name);
    check(Object.keys(config.airport.fromAirport), "airport.fromAirport");
    check(Object.keys(config.airport.toAirport), "airport.toAirport");
  });

export type TransportConfig = z.infer<typeof transportSchema>;

export const AIRPORT_SLUG = "airport-transfers";
export const AIRPORT_NAME = "Sir Seewoosagur Ramgoolam International Airport";
export const TO_CONFIRM = "Price to be confirmed by a planner";
