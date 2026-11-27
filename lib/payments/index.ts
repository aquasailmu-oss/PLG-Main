import "server-only";
import { required } from "@/lib/env";
import { createMockProvider } from "./mock";
import { createPayPalProvider } from "./paypal";
import type { PaymentProvider } from "./types";

export type * from "./types";

type Env = Record<string, string | undefined>;

let cached: PaymentProvider | null = null;

export function selectProvider(env: Env): PaymentProvider {
  const name = env.PAYMENT_PROVIDER || (env.NODE_ENV === "production" ? "" : "mock");

  if (name === "paypal") {
    return createPayPalProvider({
      clientId: required("PAYPAL_CLIENT_ID", env.PAYPAL_CLIENT_ID),
      clientSecret: required("PAYPAL_CLIENT_SECRET", env.PAYPAL_CLIENT_SECRET),
      webhookId: required("PAYPAL_WEBHOOK_ID", env.PAYPAL_WEBHOOK_ID),
      // Sandbox unless live is asked for in so many words.
      environment: env.PAYPAL_ENV === "live" ? "live" : "sandbox",
    });
  }

  if (name === "mock") {
    // A mock in production would confirm bookings without payment.
    if (env.VERCEL_ENV === "production") {
      throw new Error("PAYMENT_PROVIDER=mock is not allowed in production.");
    }
    // The built-in webhook secret is for a developer's machine only.
    return createMockProvider(env.MOCK_WEBHOOK_SECRET || (env.VERCEL_ENV ? undefined : "local-mock-secret"));
  }

  throw new Error(`Set PAYMENT_PROVIDER to "paypal" or "mock" (got "${env.PAYMENT_PROVIDER ?? ""}").`);
}

export const paymentProvider = () => (cached ??= selectProvider(process.env));

/** Real money moves: sample (placeholder) content must not be sold. */
export const livePayments = (env: Env = process.env) => env.PAYMENT_PROVIDER === "paypal" && env.PAYPAL_ENV === "live";
