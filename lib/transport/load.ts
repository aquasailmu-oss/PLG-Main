import "server-only";
import data from "@/data/transport.json";
import { transportSchema, type TransportConfig } from "./config";

let cached: TransportConfig | null = null;

/** The price file, checked once. A mistake in it fails loudly instead of mispricing. */
export function transportConfig(): TransportConfig {
  if (cached) return cached;
  // Test hook only: priced journeys while the real file is all TBC. Never on Vercel.
  const override = !process.env.VERCEL_ENV && process.env.TRANSPORT_TEST_JSON;
  if (override) {
    const test = JSON.parse(override);
    return (cached = transportSchema.parse({
      ...data,
      ...test,
      activities: { ...data.activities, ...test.activities },
      hotels: { ...data.hotels, ...test.hotels },
    }));
  }
  return (cached = transportSchema.parse(data));
}
