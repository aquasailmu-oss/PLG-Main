import { NextResponse } from "next/server";
import { paymentProvider } from "@/lib/payments";
import { applyPaymentEvent } from "@/lib/payments/service";

// PAYMENT.CAPTURE.COMPLETED, DENIED and REFUNDED. The signature is verified
// before anything is read from the event. A non-2xx answer makes PayPal retry.
export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 100_000) return NextResponse.json({ error: "too large" }, { status: 413 });
  try {
    const event = await paymentProvider().verifyWebhook(request.headers, raw);
    if (!event) return NextResponse.json({ error: "invalid signature" }, { status: 401 });
    const done = await applyPaymentEvent(event);
    return NextResponse.json({ received: done }, { status: done ? 200 : 503 });
  } catch (error) {
    console.error("[webhook]", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "temporary failure" }, { status: 500 });
  }
}
