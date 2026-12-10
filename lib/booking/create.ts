import "server-only";
import { notifyBookingRequested } from "@/lib/email/notify";
import type { LeadGuest } from "@/lib/guest";
import { adminDb } from "@/lib/supabase/admin";
import { newReference, newToken } from "@/lib/tokens";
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

/** One order: activity, package, transport and transfers are booked, and paid, together. */
export async function createBooking(selection: Selection, details: Details): Promise<Created> {
  const priced = await priceSelection(selection);
  if (!priced.ok) return priced;
  const { item, order, plan, bundled, confirmFirst } = priced.value;

  const reference = newReference();
  const { token, hash } = newToken();
  const instant = Boolean(plan); // a priced order always pays its deposit now
  const { data, error } = await adminDb().rpc("create_order", {
    p: {
      item_id: item.id,
      package_item_id: bundled?.id,
      reference,
      date: selection.date,
      end_date: item.price_unit === "per_day" ? selection.endDate : undefined,
      guests: selection.guests,
      contact: details.contact,
      guest: details.guest,
      notes: details.notes,
      hotel: details.hotel ?? selection.transport?.pickup.place,
      total: order.total, // null while any line is still to be confirmed
      deposit: plan?.deposit ?? null,
      lines: order.lines,
      transport: selection.transport ?? null,
      airport: selection.airport ?? null,
      status: instant ? "awaiting_payment" : "requested",
      confirmation: instant && confirmFirst ? "pending" : "confirmed",
      payment: instant && plan
        ? {
            purpose: plan.purpose,
            amount: plan.dueNow,
            token_hash: hash,
            expires_at: new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString(),
          }
        : undefined,
    },
  });
  if (error) {
    const code = Object.keys(MESSAGES).find((k) => error.message.includes(k));
    if (code) return { ok: false, message: MESSAGES[code] };
    throw new Error(`create_order: ${error.message}`);
  }

  if (instant) return { ok: true, kind: "pay", token };
  await notifyBookingRequested(data as string);
  return { ok: true, kind: "requested", reference };
}
