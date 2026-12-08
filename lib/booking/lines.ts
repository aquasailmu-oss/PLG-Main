import type { Booking } from "@/lib/types";

/** The extras on a booking, without the package lines (shown separately). */
export function addOnNames(booking: Pick<Booking, "add_ons">, bundledTitle?: string): string[] {
  return booking.add_ons
    .filter((a) => a.slug !== "package-saving" && a.name !== bundledTitle)
    .map((a) => a.name);
}
