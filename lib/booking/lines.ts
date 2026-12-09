import { formatDateTime } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { vehicleById } from "@/lib/transport/fleet";
import { missingAmount } from "@/lib/order";
import type { Booking, OrderLine } from "@/lib/types";

/** "€28 · Rs 1,500", "−€70", or the to-be-confirmed wording. */
export function lineAmount(line: OrderLine): string {
  const euros = line.amount === null ? missingAmount(line) : formatPrice(line.amount).replace("-", "−");
  return line.note ? `${euros} · ${line.note}` : euros;
}

/** Pickup, drop-off and flight details as label and value pairs. */
export function journeyRows({ transport, airport }: Pick<Booking, "transport" | "airport">): [string, string][] {
  const rows: [string, string][] = [];
  if (transport) {
    rows.push(["Vehicle", vehicleById(transport.vehicle)?.name ?? transport.vehicle]);
    rows.push(["Collect from", transport.pickup.place]);
    rows.push(["Drop off at", transport.dropoff?.place ?? `${transport.pickup.place} (same place)`]);
  }
  if (airport) {
    // Flight times are local Mauritius times.
    const when = (at: string) => formatDateTime(`${at}:00+04:00`);
    if (airport.arrival) {
      rows.push(["Arriving", `${airport.arrival.flight}, ${when(airport.arrival.at)}, to ${airport.arrival.place}`]);
    }
    if (airport.departure) {
      rows.push(["Departing", `${airport.departure.flight}, ${when(airport.departure.at)}, from ${airport.departure.place}`]);
    }
    rows.push(["Transfer vehicle", vehicleById(airport.vehicle)?.name ?? airport.vehicle]);
    rows.push(["Transfer guests and bags", `${airport.guests} guests, ${airport.luggage} bags`]);
  }
  return rows;
}
