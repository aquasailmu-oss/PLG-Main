// What a guest chose, with places resolved to zones.
import { z } from "zod";
import { isIsoDate, todayInMauritius } from "@/lib/dates";
import { fitsParty, vehicleById, type VehicleId } from "./fleet";

const text = (max: number) => z.string().trim().max(max);

export type Place = { place: string; area?: string };

export type TransportChoice = { pickup: Place; dropoff?: Place; vehicle: VehicleId };

export type AirportLeg = Place & { flight: string; at: string };

export type AirportChoice = {
  direction: "arrival" | "departure" | "return";
  vehicle: VehicleId;
  guests: number;
  luggage: number;
  arrival?: AirportLeg;
  departure?: AirportLeg;
};

type Issue = (path: string, message: string) => void;

const FIELDS = [
  "transport",
  "transportVehicle",
  "pickupHotel",
  "pickupArea",
  "otherDropoff",
  "dropoffHotel",
  "dropoffArea",
  "airport",
  "airportVehicle",
  "arrivalFlight",
  "arrivalAt",
  "arrivalHotel",
  "arrivalArea",
  "departureFlight",
  "departureAt",
  "departureHotel",
  "departureArea",
  "airportGuests",
  "luggage",
] as const;

export type TransportFields = Partial<Record<(typeof FIELDS)[number], string>>;

export const readTransportFields = (params: URLSearchParams): TransportFields =>
  Object.fromEntries(FIELDS.flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : [])));

export const TRANSPORT_FIELD_NAMES: readonly string[] = FIELDS;

const place = (hotel: string | undefined, area: string | undefined): Place => ({
  place: text(200).parse(hotel ?? "").slice(0, 200),
  area: area || undefined,
});

/** One of the two vehicles, and it must hold the party. */
function vehicleOf(raw: string | undefined, guests: number, field: string, issue: Issue): VehicleId {
  const vehicle = vehicleById(raw);
  if (!vehicle) issue(field, "Choose a vehicle");
  else if (!fitsParty(vehicle.id, guests)) issue(field, `The ${vehicle.name} holds ${vehicle.capacity}`);
  return (vehicle?.id ?? "toyota-voxy") as VehicleId;
}

function leg(fields: TransportFields, kind: "arrival" | "departure", issue: Issue, fallback?: Place): AirportLeg {
  const flight = (fields[`${kind}Flight`] ?? "").trim().toUpperCase();
  const at = fields[`${kind}At`] ?? "";
  let where = place(fields[`${kind}Hotel`], fields[`${kind}Area`]);
  if (!where.place && fallback) where = fallback;
  if (!/^[A-Z0-9][A-Z0-9 -]{1,9}$/.test(flight)) issue(`${kind}Flight`, `Enter the ${kind} flight number`);
  const [day, time] = at.split("T");
  if (!isIsoDate(day ?? "") || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time ?? "")) {
    issue(`${kind}At`, `Enter the ${kind} date and time`);
  } else if (day < todayInMauritius()) {
    issue(`${kind}At`, `The ${kind} date cannot be in the past`);
  }
  if (where.place.length < 2) {
    issue(`${kind}Hotel`, kind === "arrival" ? "Tell us your destination hotel" : "Tell us where to collect you");
  }
  return { ...where, flight, at };
}

/** Reads the transport and airport parts of a selection. Problems are reported through `issue`. */
export function parseTransport(
  fields: TransportFields,
  defaultGuests: number | undefined,
  issue: Issue,
): { transport?: TransportChoice; airport?: AirportChoice } {
  const result: { transport?: TransportChoice; airport?: AirportChoice } = {};

  if (fields.transport === "on") {
    const pickup = place(fields.pickupHotel, fields.pickupArea);
    if (pickup.place.length < 2) issue("pickupHotel", "Tell us where to collect you");
    let dropoff: Place | undefined;
    if (fields.otherDropoff === "on") {
      dropoff = place(fields.dropoffHotel, fields.dropoffArea);
      if (dropoff.place.length < 2) issue("dropoffHotel", "Tell us where to drop you off");
    }
    const vehicle = vehicleOf(fields.transportVehicle, defaultGuests ?? 1, "transportVehicle", issue);
    result.transport = { pickup, dropoff, vehicle };
  }

  const direction = fields.airport;
  if (direction === "arrival" || direction === "departure" || direction === "return") {
    const guests = Number(fields.airportGuests || defaultGuests);
    const luggage = Number(fields.luggage);
    if (!Number.isInteger(guests) || guests < 1 || guests > 500) issue("airportGuests", "Enter the number of guests");
    if (!fields.luggage || !Number.isInteger(luggage) || luggage < 0 || luggage > 200) {
      issue("luggage", "Enter the number of bags");
    }
    const arrival = direction !== "departure" ? leg(fields, "arrival", issue) : undefined;
    const departure =
      direction !== "arrival"
        ? leg(fields, "departure", issue, arrival ? { place: arrival.place, area: arrival.area } : undefined)
        : undefined;
    if (arrival && departure && departure.at <= arrival.at) issue("departureAt", "The departure must be after the arrival");
    const vehicle = vehicleOf(fields.airportVehicle, guests, "airportVehicle", issue);
    result.airport = { direction, vehicle, guests, luggage, arrival, departure };
  }
  return result;
}
