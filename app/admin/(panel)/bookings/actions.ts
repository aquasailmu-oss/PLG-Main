"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import type { AdminState } from "@/lib/admin/state";
import { BOOKING_STATUSES } from "@/lib/admin/statuses";
import { balanceOf, issuePaymentLink } from "@/lib/booking/payment-link";
import { todayInMauritius } from "@/lib/dates";
import { fromCents, toCents } from "@/lib/money";
import { depositPlan } from "@/lib/pricing";
import { notifyDecision } from "@/lib/email/notify";
import { adminDb } from "@/lib/supabase/admin";
import type { Booking, Payment, PaymentPurpose } from "@/lib/types";

const id = z.uuid();
const money = z.coerce.number().positive("Enter an amount above zero").max(10_000_000);

/** Confirm a request, resend a link, or ask for the balance. Amounts are checked again in the database. */
export async function sendLink(bookingId: string, _: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  id.parse(bookingId);
  const { data, error } = await adminDb().from("bookings").select("*, payments (*)").eq("id", bookingId).single();
  if (error) return { message: error.message };
  const booking = data as unknown as Booking & { payments: Payment[] };
  const { paid } = balanceOf(booking, booking.payments);

  // The total can be set or changed only while nothing has been received.
  let total = booking.total;
  let lines = booking.lines;
  const rawTotal = form.get("total");
  if (paid === 0 && booking.lines.length > 0 && form.has("line_0")) {
    const amounts = booking.lines.map((_, i) => z.coerce.number().min(-10_000_000).max(10_000_000).safeParse(form.get(`line_${i}`) || NaN));
    if (amounts.some((a) => !a.success)) return { message: "Give every line an amount (0 if there is no charge)." };
    lines = booking.lines.map((line, i) => ({ ...line, amount: fromCents(toCents(amounts[i].data!)) }));
    total = fromCents(lines.reduce((sum, l) => sum + toCents(l.amount!), 0));
    if (total <= 0) return { message: "The total must be above zero." };
  } else if (paid === 0 && rawTotal !== null) {
    const parsed = money.safeParse(rawTotal);
    if (!parsed.success) return { message: `Total: ${parsed.error.issues[0].message}` };
    total = fromCents(toCents(parsed.data));
  }
  if (total === null) return { message: "Set the total first." };
  const outstanding = fromCents(toCents(total) - toCents(paid));
  if (outstanding <= 0) return { message: "Nothing is owed on this booking." };

  const charge = String(form.get("charge") ?? "outstanding");
  const plan = depositPlan(total, booking.date, todayInMauritius());
  let amount = outstanding;
  if (charge === "deposit") {
    if (paid > 0) return { message: "A payment has already been received; send the balance instead." };
    amount = plan.deposit;
  } else if (charge === "custom") {
    const parsed = money.safeParse(form.get("amount"));
    if (!parsed.success) return { message: `Amount: ${parsed.error.issues[0].message}` };
    amount = fromCents(toCents(parsed.data));
  }
  const purpose: PaymentPurpose = amount >= outstanding ? (paid > 0 ? "balance" : "full") : paid > 0 ? "balance" : "deposit";

  const result = await issuePaymentLink({
    bookingId,
    bookingDate: booking.date,
    amount,
    purpose,
    total: paid === 0 ? total : undefined,
    deposit: paid === 0 ? (purpose === "deposit" ? amount : total) : undefined,
    lines: lines !== booking.lines ? lines : undefined,
  });
  revalidatePath("/admin", "layout");
  if (!result.ok) return { message: result.message };
  return {
    ok: true,
    link: result.url,
    message: result.emailed
      ? `Payment link emailed to ${booking.contact.email}.`
      : "Link created, but the email was NOT sent (check the Resend settings). Copy the link below and send it yourself.",
  };
}

export async function changeStatus(bookingId: string, _: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const status = z.enum(BOOKING_STATUSES).safeParse(form.get("status"));
  if (!status.success) return { message: "Choose a status." };
  const { error } = await adminDb().rpc("set_booking_status", { p_booking_id: id.parse(bookingId), p_status: status.data });
  if (error) return { message: error.message };
  revalidatePath("/admin", "layout");
  return {
    ok: true,
    message:
      status.data === "cancelled" || status.data === "refunded"
        ? "Status saved and open payment links closed. This does not move money: refund in PayPal if needed."
        : "Status saved.",
  };
}

export async function saveNotes(bookingId: string, _: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const notes = z.string().max(4000).parse(form.get("admin_notes") ?? "");
  const { error } = await adminDb()
    .from("bookings")
    .update({ admin_notes: notes || null })
    .eq("id", id.parse(bookingId));
  if (error) return { message: error.message };
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Notes saved." };
}

/** A planner accepts or declines a request whose deposit is already paid. Declining cancels it; the refund is made in PayPal. */
export async function decideBooking(bookingId: string, decision: "confirmed" | "declined"): Promise<AdminState> {
  await requireAdmin();
  const { error } = await adminDb().rpc("decide_booking", { p_booking_id: id.parse(bookingId), p_decision: decision });
  if (error) return { message: error.message };
  await notifyDecision(bookingId, decision);
  revalidatePath("/admin", "layout");
  return {
    ok: true,
    message:
      decision === "confirmed"
        ? "Date confirmed and the guest emailed."
        : "Request declined and the guest emailed. Now refund the deposit in PayPal: the site does not move money.",
  };
}
