import "server-only";
import { addDays } from "@/lib/dates";
import { siteUrl } from "@/lib/env";
import { sendPaymentLink } from "@/lib/email/notify";
import { fromCents, toCents } from "@/lib/money";
import { adminDb } from "@/lib/supabase/admin";
import { newToken } from "@/lib/tokens";
import type { Booking, OrderLine, Payment, PaymentPurpose } from "@/lib/types";

const LINK_DAYS = 7;

/** Money received and not refunded, and what is still owed. */
export function balanceOf(booking: Pick<Booking, "total">, payments: Payment[]) {
  const netCents = payments
    .filter((p) => ["paid", "partially_refunded", "refunded"].includes(p.status))
    .reduce((sum, p) => sum + toCents(p.amount) - toCents(p.refunded_amount), 0);
  const outstanding = booking.total === null ? null : fromCents(Math.max(0, toCents(booking.total) - netCents));
  return { paid: fromCents(netCents), outstanding };
}

const MESSAGES: Record<string, string> = {
  BOOKING_CLOSED: "This booking is cancelled or refunded.",
  PAYMENT_IN_PROGRESS: "A payment is being processed or needs review. Wait for it, or check PayPal first.",
  ALREADY_PAID_CANNOT_REPRICE: "Money has been received, so the total cannot be changed.",
  NO_PRICE: "Set a total first.",
  AMOUNT_EXCEEDS_OUTSTANDING: "The amount is more than what is still owed.",
  SOLD_OUT: "There is no capacity left on that date. Raise the capacity first.",
};

export type LinkResult = { ok: true; url: string; emailed: boolean } | { ok: false; message: string };

/**
 * Creates a single-use payment link (request confirmations and balances) and
 * emails it. The token is shown once here; only its hash is stored.
 */
export async function issuePaymentLink(input: {
  bookingId: string;
  bookingDate: string;
  amount: number;
  purpose: PaymentPurpose;
  total?: number;
  deposit?: number;
  /** the planner's confirmed amounts: they become the guest's bill */
  lines?: OrderLine[];
}): Promise<LinkResult> {
  const { token, hash } = newToken();
  // Seven days, but never past the end of the activity day in Mauritius (UTC+4).
  const week = Date.now() + LINK_DAYS * 86_400_000;
  const endOfDay = Date.parse(`${addDays(input.bookingDate, 1)}T00:00:00+04:00`);
  if (endOfDay <= Date.now()) return { ok: false, message: "The booking date has passed." };
  const expiresAt = new Date(Math.min(week, endOfDay)).toISOString();

  const { error } = await adminDb().rpc("issue_payment_link", {
    p_booking_id: input.bookingId,
    p_purpose: input.purpose,
    p_amount: input.amount,
    p_token_hash: hash,
    p_expires_at: expiresAt,
    p_total: input.total ?? null,
    p_deposit: input.deposit ?? null,
  });
  if (error) {
    const code = Object.keys(MESSAGES).find((k) => error.message.includes(k));
    if (code) return { ok: false, message: MESSAGES[code] };
    throw new Error(`issue_payment_link: ${error.message}`);
  }

  // Saved before the email is written, so that the email shows the confirmed amounts.
  if (input.lines) {
    const saved = await adminDb().from("bookings").update({ lines: input.lines }).eq("id", input.bookingId);
    if (saved.error) throw new Error(`save lines: ${saved.error.message}`);
  }

  const url = `${siteUrl()}/pay/${token}`;
  const emailed = await sendPaymentLink({ bookingId: input.bookingId, url, amount: input.amount, purpose: input.purpose, expiresAt });
  return { ok: true, url, emailed };
}
