import "server-only";
import { notifyBookingRequested } from "@/lib/email/notify";
import { adminDb } from "@/lib/supabase/admin";
import { newReference, newToken } from "@/lib/tokens";
import type { LeadGuest } from "@/lib/guest";
import type { Contact } from "@/lib/types";
import type { Selection } from "@/lib/validation";
import { priceSelection } from "./quote";

/** An unpaid instant booking holds its seats this long (plan 13.3). */
export const HOLD_MINUTES = 30;

const MESSAGES: Record<string, string> = {
  SOLD_OUT: "That date has just been taken. Please choose another, or speak to a planner.",
  ITEM_UNAVAILABLE: "This experience is no longer available.",
  INVALID_DATE: "Please choose a date from today onwards.",
  TOO_MANY_GUESTS: "That is more guests than this takes.",
};

export type Created =
  | { ok: true; kind: "pay"; token: string }
  | { ok: true; kind: "requested"; reference: string }
  | { ok: false; message: string };

export type Details = { contact: Contact; guest: LeadGuest; hotel?: string; notes?: string };

async function insertBooking(payload: Record<string, unknown>): Promise<{ id: string } | { error: string }> {
  const { data, error } = await adminDb().rpc("create_booking_with_guest", { p: payload });
  if (error) {
    const code = Object.keys(MESSAGES).find((k) => error.message.includes(k));
    if (code) return { error: MESSAGES[code] };
    throw new Error(`create_booking_with_guest: ${error.message}`);
  }
  return { id: data as string };
}

export async function createBooking(selection: Selection, details: Details): Promise<Created> {
  const priced = await priceSelection(selection);
  if (!priced.ok) return priced;
  const { item, mode, quote, plan, vehicle, addOns, bundled } = priced.value;

  const reference = newReference();
  const { token, hash } = newToken();
  const base = {
    contact: details.contact,
    guest: details.guest,
    guests: selection.guests,
    notes: details.notes,
    status: "requested",
  };

  const booking = await insertBooking({
    ...base,
    item_id: item.id,
    package_item_id: bundled?.id,
    reference,
    date: selection.date,
    end_date: item.price_unit === "per_day" ? selection.endDate : undefined,
    total: quote?.total ?? null, // for a request this is the estimate a planner confirms
    deposit: plan?.deposit ?? null,
    // Without a full price, keep the choices so the planner sees them.
    add_ons: quote?.addOns ?? addOns.map((a) => ({ slug: a.slug, name: a.name, amount: null })),
    hotel: details.hotel ?? selection.vehicleHotel,
    ...(mode === "instant" && plan
      ? {
          status: "awaiting_payment",
          payment: {
            purpose: plan.purpose,
            amount: plan.dueNow,
            token_hash: hash,
            expires_at: new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString(),
          },
        }
      : {}),
  });
  if ("error" in booking) return { ok: false, message: booking.error };

  // The vehicle add-on is its own request: a planner confirms it and sends a link.
  if (vehicle) {
    const from = selection.vehicleFrom ?? selection.date;
    const child = await insertBooking({
      ...base,
      item_id: vehicle.id,
      reference: newReference(),
      parent_booking_id: booking.id,
      date: from,
      end_date: selection.vehicleTo ?? from,
      total: null,
      deposit: null,
      hotel: selection.vehicleHotel,
      pickup_time: selection.vehicleTime,
      notes: selection.vehicleNotes,
    });
    if ("error" in child) {
      await adminDb()
        .from("bookings")
        .update({ admin_notes: `Guest also asked for ${vehicle.title} from ${from}; it was not available.` })
        .eq("id", booking.id);
    } else {
      await notifyBookingRequested(child.id);
    }
  }

  if (mode === "instant" && plan) return { ok: true, kind: "pay", token };
  await notifyBookingRequested(booking.id);
  return { ok: true, kind: "requested", reference };
}
