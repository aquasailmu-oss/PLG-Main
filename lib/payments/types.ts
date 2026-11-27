// The payment-provider interface. Pages and routes only know these types, so
// MIPS or MobiPaid can be added as another implementation of PaymentProvider.

export type Money = { amount: number; currency: "EUR" };

/** What the browser needs to draw the payment panel. Never contains a secret. */
export type ClientConfig = { kind: "paypal"; clientId: string; currency: "EUR" } | { kind: "mock" };
// A redirect-only vendor would add { kind: "redirect" } here, return the URL from
// createOrder, and get one more branch in components/payment/PaymentPanel.tsx.

export type CreateOrderInput = {
  paymentId: string;
  reference: string;
  description: string;
  money: Money;
};

export type CaptureResult =
  | { status: "completed" | "pending"; captureId: string; amount: number; currency: string }
  /** retryable: the guest may choose another card for the same order */
  | { status: "declined"; retryable: boolean; captureId?: string };

/** A verified webhook, translated into our own words. */
export type PaymentEvent =
  | {
      type: "capture_completed" | "capture_denied";
      eventId: string;
      paymentId: string | null;
      orderId: string | null;
      captureId: string;
      amount: number;
      currency: string;
    }
  | {
      type: "capture_refunded";
      eventId: string;
      paymentId: string | null;
      captureId: string;
      refundId: string;
      amount: number;
      currency: string;
    }
  | { type: "ignored"; eventId: string; name: string };

export interface PaymentProvider {
  readonly name: "paypal" | "mock";
  /** True when real money moves. */
  readonly live: boolean;
  clientConfig(): ClientConfig;
  createOrder(input: CreateOrderInput): Promise<{ orderId: string }>;
  /**
   * Takes the money for an approved order. Throws when the outcome is unknown
   * (network or provider failure); the webhook then settles it.
   */
  captureOrder(input: { orderId: string; money: Money; simulate?: "decline" }): Promise<CaptureResult>;
  /** Returns null when the signature is not valid. Throws if it cannot be checked right now. */
  verifyWebhook(headers: Headers, rawBody: string): Promise<PaymentEvent | null>;
}
