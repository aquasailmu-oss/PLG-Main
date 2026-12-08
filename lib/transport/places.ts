import type { TransportConfig } from "./config";

/** Everything the pickup search suggests: listed hotels, then areas and coasts. */
export function placeOptions(config: TransportConfig): string[] {
  return [...Object.keys(config.hotels), ...config.zones.flatMap((z) => [...z.areas, z.name])];
}
