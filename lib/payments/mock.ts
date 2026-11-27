import "server-only";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { toPaymentEvent } from "./paypal-events";
import type { PaymentProvider } from "./types";

/** Local testing only: no money moves. Webhooks are PayPal-shaped and HMAC signed. */
export function createMockProvider(webhookSecret: string | undefined): PaymentProvider {
  return {
    name: "mock",
    live: false,
    clientConfig: () => ({ kind: "mock" }),

    async createOrder() {
      return { orderId: `MOCK-ORDER-${randomUUID()}` };
    },

    async captureOrder({ orderId, money, simulate }) {
      if (simulate === "decline") return { status: "declined", retryable: true };
      const captureId = `MOCK-CAP-${createHash("sha256").update(orderId).digest("hex").slice(0, 20)}`;
      return { status: "completed", captureId, amount: money.amount, currency: money.currency };
    },

    async verifyWebhook(headers, rawBody) {
      const given = headers.get("x-mock-signature");
      if (!webhookSecret || !given) return null;
      const expected = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
      const a = Buffer.from(given);
      const b = Buffer.from(expected);
      if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
      try {
        return toPaymentEvent(JSON.parse(rawBody));
      } catch {
        return null;
      }
    },
  };
}
