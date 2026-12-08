import type { Item } from "./types";

type Checked = Pick<
  Item,
  "type" | "price" | "price_unit" | "duration" | "max_guests" | "inclusions" | "exclusions" | "request_only" | "area"
>;

/** The facts an experience needs that have not been supplied yet. */
export function tbcFields(item: Checked): string[] {
  if (item.type !== "activity") return [];
  const missing: [boolean, string][] = [
    [item.price === null, "price"],
    [item.price_unit === null, "per person or per group"],
    [item.duration === null, "duration"],
    [item.max_guests === null, "maximum guests"],
    [item.inclusions.length === 0, "included"],
    [item.exclusions.length === 0, "not included"],
    [item.request_only === null, "booking mode"],
    [item.area === null, "coast"],
  ];
  return missing.filter(([isMissing]) => isMissing).map(([, label]) => label);
}

const COASTS: Record<string, string> = {
  north: "North coast",
  "north-west": "North West coast",
  west: "West coast",
  "south-west": "South West coast",
  "le-morne": "Le Morne",
  "south-east": "South East coast",
  east: "East coast",
  central: "Central",
};

export const coastLabel = (area: string | null) => (area ? (COASTS[area] ?? area) : "Coast TBC");
