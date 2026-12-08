import { AIRPORT_SLUG } from "./transport/config";
import type { Item } from "./types";

export type BookingMode = "instant" | "request" | "enquiry";

type ModeInput = Pick<Item, "type" | "price" | "price_unit" | "request_only" | "enquiry_only" | "is_placeholder"> & {
  slug?: string;
};

/**
 * How a guest acts and pays (plan 1.2):
 * instant = pay on our checkout now; request = a planner confirms, then an
 * emailed payment link; enquiry = a form only.
 *
 * `livePayments` is true when real money moves: sample content is never sold then.
 */
export function bookingMode(item: ModeInput, livePayments = false): BookingMode {
  if (item.type === "stay" || item.enquiry_only) return "enquiry";
  if (livePayments && item.is_placeholder) return "enquiry";
  // Airport transfers are priced by journey, so the service itself carries no price.
  if (item.type === "service" && item.slug === AIRPORT_SLUG) return item.request_only === false ? "instant" : "request";
  // Instant only when it is switched on AND the price is complete; TBC means request.
  if (item.type === "vehicle" || item.request_only !== false || item.price === null || item.price_unit === null) {
    return "request";
  }
  return "instant";
}

export const MODE_LABEL: Record<BookingMode, string> = {
  instant: "Reserve now",
  request: "Request to book",
  enquiry: "Enquire",
};
