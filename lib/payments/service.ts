import "server-only";
import { notifyPaymentReceived } from "@/lib/email/notify";
import { adminDb } from "@/lib/supabase/admin";
import { hashToken, isTokenShaped } from "@/lib/tokens";
import type { Booking, Item, Payment, PaymentStatus } from "@/lib/types";
import { livePayments, paymentProvider } from "./index";
import type { PaymentEvent } from "./types";

export type PaymentContext = {
  payment: Payment;
  booking: Booking;
  item: Pick<Item, "title" | "slug" | "type" | "is_placeholder">;
  /** the second activity of a package */
  bundled: Pick<Item, "title" | "is_placeholder"> | null;
  payments: Payment[];
};

/** Everything behind a payment link. The token itself is never stored. */
export async function findByToken(token: string): Promise<PaymentContext | null> {
  if (!isTokenShaped(token)) return null;
  const db = adminDb();
  const { data: payment, error } = await db.from("payments").select("*").eq("token_hash", hashToken(token)).maybeSingle();
  if (error) throw new Error(error.message);
  if (!payment) return null;
  const { data: booking, error: bookingError } = await db
    .from("bookings")
    .select(
      "*, item:items!bookings_item_id_fkey (title, slug, type, is_placeholder), bundled:items!bookings_package_item_id_fkey (title, is_placeholder), payments (*)",
    )
    .eq("id", payment.booking_id)
    .single();
  if (bookingError) throw new Error(bookingError.message);
  const { item, bundled, payments, ...rest } = booking as unknown as Booking & {
    item: PaymentContext["item"];
    bundled: PaymentContext["bundled"];
    payments: Payment[];
  };
  return { payment: payment as Payment, booking: rest, item, bundled, payments };
}

/** ok, or why this payment cannot be taken. */
export type Blocker =
  | "not_found"
  | "already_paid"
  | "void"
  | "in_progress"
  | "expired"
  | "cancelled"
  | "sold_out"
  | "mismatch"
  | "sample_item"
  | "provider_error";

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await adminDb().rpc(name, args);
  if (error) throw new Error(`${name}: ${error.message}`);
  return data as T;
}

export async function createOrderForToken(
  token: string,
): Promise<{ ok: true; orderId: string } | { ok: false; reason: Blocker }> {
  const context = await findByToken(token);
  if (!context) return { ok: false, reason: "not_found" };
  const { payment, booking, item, bundled } = context;
  if (livePayments() && (item.is_placeholder || bundled?.is_placeholder)) return { ok: false, reason: "sample_item" };

  const before = await rpc<string>("prepare_payment", { p_payment_id: payment.id });
  if (before !== "ok") return { ok: false, reason: before as Blocker };

  const provider = paymentProvider();
  let orderId: string;
  try {
    // The amount comes from our database row. Nothing from the browser is used.
    ({ orderId } = await provider.createOrder({
      paymentId: payment.id,
      reference: booking.reference,
      description: `${item.title} (${booking.reference})`,
      money: { amount: payment.amount, currency: payment.currency },
    }));
  } catch (error) {
    console.error("[payments create]", error instanceof Error ? error.message : error);
    return { ok: false, reason: "provider_error" };
  }

  const attached = await rpc<string>("prepare_payment", {
    p_payment_id: payment.id,
    p_order_id: orderId,
    p_provider: provider.name,
  });
  return attached === "ok" ? { ok: true, orderId } : { ok: false, reason: attached as Blocker };
}

export type ApplyResult = {
  found: boolean;
  newly_paid?: boolean;
  applied?: boolean;
  retry?: boolean;
  payment_id?: string;
  booking_id?: string;
  payment_status?: string;
  booking_status?: string;
};

export type CaptureOutcome =
  | { status: "completed" }
  | { status: "pending" }
  | { status: "unknown" }
  | { status: "declined"; retryable: boolean }
  | { status: "blocked"; reason: Blocker };

export async function captureForToken(token: string, orderId: string, simulate?: "decline"): Promise<CaptureOutcome> {
  const context = await findByToken(token);
  if (!context) return { status: "blocked", reason: "not_found" };
  const { payment } = context;

  const claim = await rpc<string>("begin_capture", { p_payment_id: payment.id, p_order_id: orderId });
  if (claim === "already_paid") return { status: "completed" };
  if (claim !== "ok") return { status: "blocked", reason: claim as Blocker };

  const provider = paymentProvider();
  let result;
  try {
    result = await provider.captureOrder({
      orderId,
      money: { amount: payment.amount, currency: payment.currency },
      simulate: provider.name === "mock" ? simulate : undefined,
    });
  } catch (error) {
    // The money may or may not have moved. Leave it "capturing"; the webhook decides.
    console.error("[payments capture]", error instanceof Error ? error.message : error);
    return { status: "unknown" };
  }

  if (result.status === "declined") {
    await rpc("apply_capture", {
      p_payment_id: payment.id,
      p_order_id: orderId,
      p_capture_id: result.captureId ?? null,
      p_status: "denied",
    });
    return { status: "declined", retryable: result.retryable };
  }

  const applied = await rpc<ApplyResult>("apply_capture", {
    p_payment_id: payment.id,
    p_order_id: orderId,
    p_capture_id: result.captureId,
    p_status: result.status,
    p_amount: result.amount,
    p_currency: result.currency,
  });
  if (applied.newly_paid) await notifyPaymentReceived(applied.booking_id!, applied.payment_id!);
  return { status: applied.payment_status === "paid" ? "completed" : "pending" };
}

/** Matches the 45 seconds in begin_capture, with a little room for clock drift. */
const STALE_CAPTURE_MS = 46_000;

/**
 * The status shown to a waiting guest. If a capture was left hanging (timeout,
 * crash), the same order is asked about again: PayPal either reports the earlier
 * capture or takes the approved payment now.
 */
export async function paymentStatus(token: string): Promise<PaymentStatus | null> {
  const context = await findByToken(token);
  if (!context) return null;
  const { status, provider_order_id, updated_at } = context.payment;
  if (status === "capturing" && provider_order_id && Date.now() - Date.parse(updated_at) > STALE_CAPTURE_MS) {
    await captureForToken(token, provider_order_id);
    return (await findByToken(token))?.payment.status ?? null;
  }
  return status;
}

/** Applies a verified webhook. Returns false when the provider should send it again later. */
export async function applyPaymentEvent(event: PaymentEvent): Promise<boolean> {
  if (event.type === "ignored") return true;

  if (event.type === "capture_refunded") {
    if (event.currency !== "EUR") {
      console.error(`[webhook] refund ${event.refundId} in ${event.currency}: not applied`);
      return true;
    }
    const result = await rpc<ApplyResult>("apply_refund", {
      p_payment_id: event.paymentId,
      p_capture_id: event.captureId,
      p_refund_id: event.refundId,
      p_amount: event.amount,
    });
    if (!result.found) console.warn(`[webhook] refund for unknown capture ${event.captureId}`);
    return !result.retry;
  }

  const result = await rpc<ApplyResult>("apply_capture", {
    p_payment_id: event.paymentId,
    p_order_id: event.orderId,
    p_capture_id: event.captureId,
    p_status: event.type === "capture_completed" ? "completed" : "denied",
    p_amount: event.amount,
    p_currency: event.currency,
  });
  if (!result.found) console.warn(`[webhook] no payment matches capture ${event.captureId}`);
  if (result.payment_status === "review") console.error(`[webhook] amount mismatch on payment ${result.payment_id}`);
  if (result.newly_paid) await notifyPaymentReceived(result.booking_id!, result.payment_id!);
  return true;
}
