"use client";

import { todayInMauritius } from "@/lib/dates";
import type { TransportConfig } from "@/lib/transport/config";
import type { AirportChoice, TransportFields } from "@/lib/transport/selection";
import { fitsParty, vehicleById } from "@/lib/transport/fleet";
import { PlaceFields } from "./PlaceFields";
import { VehicleChoice } from "./VehicleChoice";

export type AirportValue = Pick<
  TransportFields,
  | "airport"
  | "airportVehicle"
  | "arrivalFlight"
  | "arrivalAt"
  | "arrivalHotel"
  | "arrivalArea"
  | "departureFlight"
  | "departureAt"
  | "departureHotel"
  | "departureArea"
  | "airportGuests"
  | "luggage"
>;

const DIRECTIONS = [
  ["arrival", "Arrival: airport to hotel"],
  ["departure", "Departure: hotel to airport"],
  ["return", "Return: both ways"],
] as const;

/** The current choice, for the price preview. The server checks it properly. */
export function airportPreview(value: AirportValue, defaultGuests: number): AirportChoice | null {
  const direction = DIRECTIONS.find(([d]) => d === value.airport)?.[0];
  if (!direction) return null;
  const leg = (place = "", area = "", at = "", flight = "") => (place.trim().length >= 2 ? { place: place.trim(), area, at, flight } : undefined);
  const arrival = direction !== "departure" ? leg(value.arrivalHotel, value.arrivalArea, value.arrivalAt, value.arrivalFlight) : undefined;
  const departure =
    direction !== "arrival"
      ? (leg(value.departureHotel, value.departureArea, value.departureAt, value.departureFlight) ??
        (direction === "return" ? arrival : undefined))
      : undefined;
  const guests = Number(value.airportGuests) || defaultGuests;
  const vehicle = vehicleById(value.airportVehicle);
  return {
    direction,
    // A vehicle that is too small for the party counts as not chosen yet.
    vehicle: (vehicle && fitsParty(vehicle.id, guests) ? vehicle.id : "") as AirportChoice["vehicle"],
    guests,
    luggage: Number(value.luggage) || 0,
    arrival,
    departure,
  };
}

type Props = {
  config: TransportConfig;
  value: AirportValue;
  defaultGuests: number;
  onChange: (patch: AirportValue) => void;
  /** false where "no transfer" is a possible answer */
  required?: boolean;
};

export function AirportFields({ config, value, defaultGuests, onChange, required = false }: Props) {
  const min = `${todayInMauritius()}T00:00`;
  const direction = value.airport ?? "";
  const input = (name: keyof AirportValue, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="field">
      <span>{label}</span>
      <input
        className="input"
        name={name}
        required
        value={value[name] ?? ""}
        onChange={(e) => onChange({ [name]: e.target.value })}
        {...props}
      />
    </label>
  );
  return (
    <div className="grid gap-3">
      <label className="field">
        <span>Direction</span>
        <select
          className="input"
          name="airport"
          required={required}
          value={direction}
          onChange={(e) => onChange({ airport: e.target.value })}
        >
          <option value="">{required ? "Choose" : "No airport transfer"}</option>
          {DIRECTIONS.map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {(direction === "arrival" || direction === "return") && (
        <>
          {input("arrivalFlight", "Arrival flight number", { maxLength: 10 })}
          {input("arrivalAt", "Arrival date and time", { type: "datetime-local", min })}
          <PlaceFields
            config={config}
            prefix="arrival"
            label="Destination hotel"
            place={value.arrivalHotel ?? ""}
            area={value.arrivalArea ?? ""}
            onChange={(p) =>
              onChange({ ...(p.place !== undefined && { arrivalHotel: p.place }), ...(p.area !== undefined && { arrivalArea: p.area }) })
            }
          />
        </>
      )}
      {(direction === "departure" || direction === "return") && (
        <>
          {input("departureFlight", "Departure flight number", { maxLength: 10 })}
          {input("departureAt", "Departure date and time", { type: "datetime-local", min: value.arrivalAt || min })}
          <PlaceFields
            config={config}
            prefix="departure"
            label={direction === "return" ? "Pickup hotel (empty = same as arrival)" : "Pickup hotel"}
            required={direction !== "return"}
            place={value.departureHotel ?? ""}
            area={value.departureArea ?? ""}
            onChange={(p) =>
              onChange({ ...(p.place !== undefined && { departureHotel: p.place }), ...(p.area !== undefined && { departureArea: p.area }) })
            }
          />
        </>
      )}
      {direction && (
        <VehicleChoice
          name="airportVehicle"
          value={value.airportVehicle ?? ""}
          guests={Number(value.airportGuests || defaultGuests) || 1}
          onChange={(id) => onChange({ airportVehicle: id })}
        />
      )}
      {direction && (
        <div className="grid grid-cols-2 gap-3">
          <label className="field">
            <span>Transfer guests</span>
            <input
              className="input"
              type="number"
              name="airportGuests"
              min={1}
              max={500}
              required
              value={value.airportGuests ?? String(defaultGuests)}
              onChange={(e) => onChange({ airportGuests: e.target.value })}
            />
          </label>
          {input("luggage", "Bags", { type: "number", min: 0, max: 200 })}
        </div>
      )}
    </div>
  );
}
