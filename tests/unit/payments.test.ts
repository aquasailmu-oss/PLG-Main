import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { selectProvider } from "@/lib/payments";
import { createMockProvider } from "@/lib/payments/mock";
import { createPayPalProvider } from "@/lib/payments/paypal";
import { toPaymentEvent } from "@/lib/payments/paypal-events";

const PAYMENT_ID = "1b4e28ba-2fa1-4d2b-883f-0016d3cca427";
const money = { amount: 99, currency: "EUR" as const };
const config = { clientId: "id", clientSecret: "secret", webhookId: "WH-1", environment: "sandbox" as const };

type Reply = { status?: number; body: unknown };

/** Fake PayPal: answers the token call, then each reply in turn. */
function fakePayPal(...replies: Reply[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/v1/oauth2/token")) return Response.json({ access_token: "tok", expires_in: 3600 });
    calls.push({ url, init });
    const reply = replies.shift();
    if (!reply) throw new Error("unexpected call");
    return Response.json(reply.body, { status: reply.status ?? 200 });
  });
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

const order = (status: string) => ({
  purchase_units: [{ payments: { captures: [{ id: "CAP1", status, amount: { value: "99.00", currency_code: "EUR" } }] } }],
});

describe("PayPal provider", () => {
  it("creates a sandbox order with the server amount and our payment id", async () => {
    const calls = fakePayPal({ status: 201, body: { id: "ORDER1" } });
    const result = await createPayPalProvider(config).createOrder({ paymentId: PAYMENT_ID, reference: "PLG-1", description: "Hike", money });
    expect(result).toEqual({ orderId: "ORDER1" });
    expect(calls[0].url).toBe("https://api-m.sandbox.paypal.com/v2/checkout/orders");
    const body = JSON.parse(calls[0].init.body as string);
    expect(body.intent).toBe("CAPTURE");
    expect(body.purchase_units[0]).toMatchObject({ custom_id: PAYMENT_ID, amount: { currency_code: "EUR", value: "99.00" } });
    expect(body.application_context.shipping_preference).toBe("NO_SHIPPING");
  });

  it("uses the live address only when asked", async () => {
    const calls = fakePayPal({ status: 201, body: { id: "O" } });
    await createPayPalProvider({ ...config, environment: "live" }).createOrder({ paymentId: PAYMENT_ID, reference: "r", description: "d", money });
    expect(calls[0].url.startsWith("https://api-m.paypal.com/")).toBe(true);
  });

  it("reads a completed capture", async () => {
    fakePayPal({ status: 201, body: order("COMPLETED") });
    await expect(createPayPalProvider(config).captureOrder({ orderId: "O", money })).resolves.toEqual({
      status: "completed",
      captureId: "CAP1",
      amount: 99,
      currency: "EUR",
    });
  });

  it("reports a pending capture", async () => {
    fakePayPal({ status: 201, body: order("PENDING") });
    await expect(createPayPalProvider(config).captureOrder({ orderId: "O", money })).resolves.toMatchObject({ status: "pending" });
  });

  it("lets the buyer retry after INSTRUMENT_DECLINED", async () => {
    fakePayPal({ status: 422, body: { details: [{ issue: "INSTRUMENT_DECLINED" }] } });
    await expect(createPayPalProvider(config).captureOrder({ orderId: "O", money })).resolves.toEqual({ status: "declined", retryable: true });
  });

  it("reconciles an order that was already captured", async () => {
    const calls = fakePayPal({ status: 422, body: { details: [{ issue: "ORDER_ALREADY_CAPTURED" }] } }, { body: order("COMPLETED") });
    await expect(createPayPalProvider(config).captureOrder({ orderId: "O", money })).resolves.toMatchObject({ status: "completed" });
    expect(calls[1].init.method).toBe("GET");
  });

  it("throws (outcome unknown) on a server error", async () => {
    fakePayPal({ status: 503, body: {} });
    await expect(createPayPalProvider(config).captureOrder({ orderId: "O", money })).rejects.toThrow(/503/);
  });

  const headers = new Headers({
    "paypal-auth-algo": "SHA256withRSA",
    "paypal-cert-url": "https://api.paypal.com/cert",
    "paypal-transmission-id": "t1",
    "paypal-transmission-sig": "sig",
    "paypal-transmission-time": "2027-01-01T00:00:00Z",
  });
  // Odd spacing and an escaped character: both must reach PayPal untouched.
  const raw = `{"id":"WH-EVT",  "event_type":"PAYMENT.CAPTURE.COMPLETED","resource":{"id":"CAP1","note":"caf\\u00e9","custom_id":"${PAYMENT_ID}","amount":{"value":"99.00","currency_code":"EUR"},"supplementary_data":{"related_ids":{"order_id":"ORDER1"}}}}`;

  it("verifies the signature with the untouched body", async () => {
    const calls = fakePayPal({ body: { verification_status: "SUCCESS" } });
    const event = await createPayPalProvider(config).verifyWebhook(headers, raw);
    expect(event).toMatchObject({ type: "capture_completed", captureId: "CAP1", orderId: "ORDER1", paymentId: PAYMENT_ID, amount: 99 });
    expect(calls[0].url).toContain("/v1/notifications/verify-webhook-signature");
    const sent = calls[0].init.body as string;
    expect(sent).toContain(`"webhook_event":${raw}}`);
    expect(JSON.parse(sent)).toMatchObject({ webhook_id: "WH-1", transmission_id: "t1" });
  });

  it("rejects a failed verification", async () => {
    fakePayPal({ body: { verification_status: "FAILURE" } });
    await expect(createPayPalProvider(config).verifyWebhook(headers, raw)).resolves.toBeNull();
  });

  it("rejects missing headers and non-JSON without calling PayPal", async () => {
    const calls = fakePayPal();
    const provider = createPayPalProvider(config);
    await expect(provider.verifyWebhook(new Headers(), raw)).resolves.toBeNull();
    await expect(provider.verifyWebhook(headers, 'x},"webhook_id":"other"')).resolves.toBeNull();
    expect(calls).toHaveLength(0);
  });

  it("asks for a retry when verification is unavailable", async () => {
    fakePayPal({ status: 500, body: {} });
    await expect(createPayPalProvider(config).verifyWebhook(headers, raw)).rejects.toThrow();
  });
});

describe("webhook events", () => {
  const resource = { amount: { value: "10.00", currency_code: "EUR" } };

  it("takes the capture id of a refund from its up link", () => {
    expect(
      toPaymentEvent({
        id: "E",
        event_type: "PAYMENT.CAPTURE.REFUNDED",
        resource: { ...resource, id: "REF1", links: [{ rel: "up", href: "https://api.paypal.com/v2/payments/captures/CAP9" }] },
      }),
    ).toMatchObject({ type: "capture_refunded", captureId: "CAP9", refundId: "REF1", amount: 10 });
  });

  it("maps a denial", () => {
    expect(toPaymentEvent({ id: "E", event_type: "PAYMENT.CAPTURE.DENIED", resource: { ...resource, id: "C" } })).toMatchObject({
      type: "capture_denied",
      captureId: "C",
    });
  });

  it("ignores other events, junk and a custom id that is not ours", () => {
    expect(toPaymentEvent({ id: "E", event_type: "CHECKOUT.ORDER.APPROVED", resource: { ...resource, id: "O" } }).type).toBe("ignored");
    expect(toPaymentEvent(null).type).toBe("ignored");
    expect(
      toPaymentEvent({ id: "E", event_type: "PAYMENT.CAPTURE.COMPLETED", resource: { ...resource, id: "C", custom_id: "1 or 1=1" } }),
    ).toMatchObject({ paymentId: null });
  });
});

describe("mock provider and selection", () => {
  it("accepts only correctly signed webhooks", async () => {
    const provider = createMockProvider("s3cret");
    const body = JSON.stringify({ id: "E", event_type: "X", resource: {} });
    const signature = createHmac("sha256", "s3cret").update(body).digest("hex");
    await expect(provider.verifyWebhook(new Headers({ "x-mock-signature": signature }), body)).resolves.toMatchObject({ type: "ignored" });
    await expect(provider.verifyWebhook(new Headers({ "x-mock-signature": "0".repeat(64) }), body)).resolves.toBeNull();
    await expect(provider.verifyWebhook(new Headers(), body)).resolves.toBeNull();
  });

  it("refuses the mock in production and requires an explicit choice", () => {
    expect(() => selectProvider({ PAYMENT_PROVIDER: "mock", VERCEL_ENV: "production" })).toThrow(/not allowed/);
    expect(() => selectProvider({ NODE_ENV: "production" })).toThrow(/PAYMENT_PROVIDER/);
    expect(() => selectProvider({ PAYMENT_PROVIDER: "stripe" })).toThrow();
    expect(selectProvider({ NODE_ENV: "development" }).name).toBe("mock");
  });

  it("defaults PayPal to the sandbox", () => {
    const env = { PAYMENT_PROVIDER: "paypal", PAYPAL_CLIENT_ID: "a", PAYPAL_CLIENT_SECRET: "b", PAYPAL_WEBHOOK_ID: "c" };
    expect(selectProvider(env).live).toBe(false);
    expect(selectProvider({ ...env, PAYPAL_ENV: "live" }).live).toBe(true);
    expect(() => selectProvider({ PAYMENT_PROVIDER: "paypal" })).toThrow(/PAYPAL_CLIENT_ID/);
  });

  it("never gives the browser a secret", () => {
    const provider = createPayPalProvider({ ...config, clientSecret: "TOPSECRET" });
    expect(JSON.stringify(provider.clientConfig())).not.toContain("TOPSECRET");
  });
});
