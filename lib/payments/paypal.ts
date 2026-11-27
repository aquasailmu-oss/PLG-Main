import "server-only";
import { randomUUID } from "node:crypto";
import { toDecimalString } from "@/lib/money";
import { toPaymentEvent } from "./paypal-events";
import type { CaptureResult, PaymentProvider } from "./types";

type Config = {
  clientId: string;
  clientSecret: string;
  webhookId: string;
  environment: "sandbox" | "live";
};

type Json = Record<string, unknown>;

const BASE = { sandbox: "https://api-m.sandbox.paypal.com", live: "https://api-m.paypal.com" };

// Issues where PayPal lets the buyer try again on the same order.
const RETRYABLE = new Set(["INSTRUMENT_DECLINED", "PAYER_ACTION_REQUIRED", "ORDER_NOT_APPROVED"]);

export class PaymentProviderError extends Error {}

/** PayPal Orders v2: create on the server, capture after the buyer approves. */
export function createPayPalProvider(config: Config): PaymentProvider {
  const base = BASE[config.environment];
  let token: { value: string; expiresAt: number } | null = null;

  async function accessToken(): Promise<string> {
    if (token && token.expiresAt > Date.now()) return token.value;
    const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
    const res = await fetch(`${base}/v1/oauth2/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
      cache: "no-store",
    });
    if (!res.ok) throw new PaymentProviderError(`PayPal sign-in failed (${res.status})`);
    const data = (await res.json()) as { access_token: string; expires_in: number };
    token = { value: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 };
    return token.value;
  }

  async function call(path: string, init: { method: "GET" | "POST"; body?: string; headers?: Record<string, string> }) {
    const res = await fetch(`${base}${path}`, {
      method: init.method,
      body: init.body,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
      headers: {
        Authorization: `Bearer ${await accessToken()}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
    });
    const body = (await res.json().catch(() => ({}))) as Json;
    return { status: res.status, ok: res.ok, body };
  }

  function readCapture(order: Json): CaptureResult | null {
    type Capture = { id: string; status: string; amount: { value: string; currency_code: string } };
    const units = order.purchase_units as { payments?: { captures?: Capture[] } }[] | undefined;
    const captures = units?.[0]?.payments?.captures ?? [];
    const capture = captures.find((c) => c.status === "COMPLETED") ?? captures.at(-1);
    if (!capture) return null;
    if (capture.status === "COMPLETED" || capture.status === "PENDING") {
      return {
        status: capture.status === "COMPLETED" ? "completed" : "pending",
        captureId: capture.id,
        amount: Number(capture.amount.value),
        currency: capture.amount.currency_code,
      };
    }
    if (capture.status === "DECLINED" || capture.status === "FAILED") {
      return { status: "declined", retryable: false, captureId: capture.id };
    }
    return null;
  }

  return {
    name: "paypal",
    live: config.environment === "live",

    clientConfig: () => ({ kind: "paypal", clientId: config.clientId, currency: "EUR" }),

    async createOrder({ paymentId, reference, description, money }) {
      const res = await call("/v2/checkout/orders", {
        method: "POST",
        headers: { "PayPal-Request-Id": randomUUID() },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [
            {
              reference_id: reference,
              custom_id: paymentId, // comes back on every capture webhook
              invoice_id: `${reference}-${paymentId.slice(0, 8)}`,
              description: description.slice(0, 127),
              amount: { currency_code: money.currency, value: toDecimalString(money.amount) },
            },
          ],
          application_context: { brand_name: "PrimaLuxGo", shipping_preference: "NO_SHIPPING", user_action: "PAY_NOW" },
        }),
      });
      if (!res.ok || typeof res.body.id !== "string") {
        throw new PaymentProviderError(`PayPal could not create the order (${res.status})`);
      }
      return { orderId: res.body.id };
    },

    async captureOrder({ orderId }) {
      const id = encodeURIComponent(orderId);
      const res = await call(`/v2/checkout/orders/${id}/capture`, {
        method: "POST",
        headers: { "PayPal-Request-Id": randomUUID(), Prefer: "return=representation" },
        body: "{}",
      });
      if (res.ok) {
        const result = readCapture(res.body);
        if (result) return result;
        throw new PaymentProviderError("PayPal returned no capture");
      }
      if (res.status === 422) {
        const issue = (res.body.details as { issue?: string }[] | undefined)?.[0]?.issue ?? "";
        if (issue === "ORDER_ALREADY_CAPTURED") {
          const order = await call(`/v2/checkout/orders/${id}`, { method: "GET" });
          const result = order.ok ? readCapture(order.body) : null;
          if (result) return result;
          throw new PaymentProviderError("PayPal order is captured but could not be read");
        }
        return { status: "declined", retryable: RETRYABLE.has(issue) };
      }
      throw new PaymentProviderError(`PayPal capture failed (${res.status})`);
    },

    async verifyWebhook(headers, rawBody) {
      const fields = {
        auth_algo: headers.get("paypal-auth-algo"),
        cert_url: headers.get("paypal-cert-url"),
        transmission_id: headers.get("paypal-transmission-id"),
        transmission_sig: headers.get("paypal-transmission-sig"),
        transmission_time: headers.get("paypal-transmission-time"),
      };
      if (Object.values(fields).some((v) => !v)) return null;
      let event: unknown;
      try {
        event = JSON.parse(rawBody);
      } catch {
        return null;
      }
      if (!event || typeof event !== "object" || Array.isArray(event)) return null;

      // The event is spliced in byte for byte: re-serialising it can break the signature check.
      const prefix = JSON.stringify({ ...fields, webhook_id: config.webhookId });
      const res = await call("/v1/notifications/verify-webhook-signature", {
        method: "POST",
        body: `${prefix.slice(0, -1)},"webhook_event":${rawBody}}`,
      });
      if (res.status === 400 || res.status === 422) return null;
      if (!res.ok) throw new PaymentProviderError(`PayPal signature check unavailable (${res.status})`);
      return res.body.verification_status === "SUCCESS" ? toPaymentEvent(event) : null;
    },
  };
}
