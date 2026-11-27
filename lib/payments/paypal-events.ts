import type { PaymentEvent } from "./types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

/** Translates a (already verified) PayPal webhook body. */
export function toPaymentEvent(body: unknown): PaymentEvent {
  const event = obj(body);
  const eventId = str(event.id) ?? "unknown";
  const name = str(event.event_type) ?? "unknown";
  const resource = obj(event.resource);
  const resourceId = str(resource.id);
  const amountObj = obj(resource.amount);
  const amount = Number(amountObj.value);
  const currency = str(amountObj.currency_code);
  const customId = str(resource.custom_id);
  const paymentId = customId && UUID.test(customId) ? customId : null;
  const ignored: PaymentEvent = { type: "ignored", eventId, name };

  if (!resourceId || !currency || !Number.isFinite(amount)) return ignored;

  if (name === "PAYMENT.CAPTURE.COMPLETED" || name === "PAYMENT.CAPTURE.DENIED" || name === "PAYMENT.CAPTURE.DECLINED") {
    return {
      type: name === "PAYMENT.CAPTURE.COMPLETED" ? "capture_completed" : "capture_denied",
      eventId,
      paymentId,
      orderId: str(obj(obj(resource.supplementary_data).related_ids).order_id),
      captureId: resourceId,
      amount,
      currency,
    };
  }

  if (name === "PAYMENT.CAPTURE.REFUNDED") {
    // The resource is the refund; its "up" link points at the capture.
    const links = Array.isArray(resource.links) ? resource.links.map(obj) : [];
    const up = str(links.find((l) => l.rel === "up")?.href);
    const captureId = up?.match(/\/captures\/([A-Za-z0-9-]+)\/?$/)?.[1];
    if (!captureId) return ignored;
    return { type: "capture_refunded", eventId, paymentId, captureId, refundId: resourceId, amount, currency };
  }

  return ignored;
}
