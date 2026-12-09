// The whole fleet. Only these two vehicles are offered, for airport transfers and
// for private transport with an activity. Nothing else is shown anywhere.

export const FLEET = [
  { id: "toyota-voxy", name: "Toyota Voxy", capacity: "4 to 5 passengers", maxPassengers: 5 },
  { id: "toyota-hiace", name: "Toyota Hiace 15-seater van", capacity: "15 passengers", maxPassengers: 15 },
] as const;

export type VehicleId = (typeof FLEET)[number]["id"];

export const VEHICLE_IDS = FLEET.map((v) => v.id) as [VehicleId, ...VehicleId[]];

export const vehicleById = (id: string | null | undefined) => FLEET.find((v) => v.id === id) ?? null;

/** Largest party any vehicle takes. A bigger group is arranged by a planner. */
export const LARGEST_PARTY = Math.max(...FLEET.map((v) => v.maxPassengers));

export const fitsParty = (id: string, guests: number) => {
  const vehicle = vehicleById(id);
  return vehicle !== null && guests <= vehicle.maxPassengers;
};
