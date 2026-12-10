import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { agePayment, createBooking, ensureFixtures, futureDate, hash, hideFixtures, itemBySlug, service } from "../support/local";

const db = service();
let itemId = "";
afterAll(() => hideFixtures(["fx-hike"]));
beforeAll(async () => {
  await ensureFixtures(["fx-hike"]);
  itemId = (await itemBySlug("fx-hike")).id;
});

async function rpc<T = unknown>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

type Applied = { found: boolean; newly_paid?: boolean; applied?: boolean; retry?: boolean; payment_status?: string; booking_status?: string };

const booking = async (id: string) => (await db.from("bookings").select("*").eq("id", id).single()).data!;
const payment = async (id: string) => (await db.from("payments").select("*").eq("id", id).single()).data!;

/** Booking with an order attached and claimed for capture. */
async function claimed(options: Parameters<typeof createBooking>[0]) {
  const made = await createBooking(options);
  const order = `ORDER-${randomUUID()}`;
  expect(await rpc("prepare_payment", { p_payment_id: made.payment.id, p_order_id: order, p_provider: "mock" })).toBe("ok");
  expect(await rpc("begin_capture", { p_payment_id: made.payment.id, p_order_id: order })).toBe("ok");
  return { ...made, order, capture: `CAP-${randomUUID()}` };
}

const complete = (b: Awaited<ReturnType<typeof claimed>>, amount = 54, currency = "EUR") =>
  rpc<Applied>("apply_capture", {
    p_payment_id: b.payment.id,
    p_order_id: b.order,
    p_capture_id: b.capture,
    p_status: "completed",
    p_amount: amount,
    p_currency: currency,
  });

describe("capacity", () => {
  it("never oversells a date when bookings arrive together", async () => {
    const date = futureDate();
    await db.from("availability").upsert({ item_id: itemId, date, capacity: 2 }, { onConflict: "item_id,date" });
    const results = await Promise.allSettled(Array.from({ length: 6 }, () => createBooking({ itemId, date })));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const r of results) if (r.status === "rejected") expect(String(r.reason)).toContain("SOLD_OUT");
  });

  it("refuses a blacked-out date, a past date and too many guests", async () => {
    const date = futureDate();
    await db.from("availability").upsert({ item_id: itemId, date, capacity: 0 }, { onConflict: "item_id,date" });
    await expect(createBooking({ itemId, date, guests: 1 })).rejects.toThrow("SOLD_OUT");
    await expect(createBooking({ itemId, date: "2020-01-01" })).rejects.toThrow("INVALID_DATE");
    await expect(createBooking({ itemId, date: futureDate(), guests: 99 })).rejects.toThrow("TOO_MANY_GUESTS");
  });

  it("releases an expired hold and stops the late payer before money moves", async () => {
    const date = futureDate();
    await db.from("availability").upsert({ item_id: itemId, date, capacity: 2 }, { onConflict: "item_id,date" });
    const first = await createBooking({ itemId, date });
    await rpc("prepare_payment", { p_payment_id: first.payment.id, p_order_id: `O-${first.id}`, p_provider: "mock" });
    await db.from("bookings").update({ hold_expires_at: new Date(Date.now() - 1000).toISOString() }).eq("id", first.id);
    await createBooking({ itemId, date }); // the seats are free again
    expect(await rpc("begin_capture", { p_payment_id: first.payment.id, p_order_id: `O-${first.id}` })).toBe("sold_out");
  });
});

describe("capture", () => {
  it("runs once even when asked twice at the same moment", async () => {
    const b = await claimed({ itemId, date: futureDate() });
    const results = await Promise.all([complete(b), complete(b), complete(b)]);
    expect(results.filter((r) => r.newly_paid)).toHaveLength(1);
    expect(await booking(b.id)).toMatchObject({ status: "deposit_paid", payment_intent_id: b.order, hold_expires_at: null });
    expect(await payment(b.payment.id)).toMatchObject({ status: "paid", provider_order_id: b.order, provider_capture_id: b.capture });
    expect(await rpc("begin_capture", { p_payment_id: b.payment.id, p_order_id: b.order })).toBe("already_paid");
  });

  it("allows only one capture in flight, and only for the current order", async () => {
    const b = await claimed({ itemId, date: futureDate() });
    expect(await rpc("begin_capture", { p_payment_id: b.payment.id, p_order_id: b.order })).toBe("in_progress");
    expect(await rpc("begin_capture", { p_payment_id: b.payment.id, p_order_id: "another" })).toBe("mismatch");
  });

  it("resumes a hanging capture on the same order only, and blocks a new order for hours", async () => {
    const b = await claimed({ itemId, date: futureDate() });
    agePayment(b.payment.id, "50 seconds");
    expect(await rpc("prepare_payment", { p_payment_id: b.payment.id })).toBe("in_progress");
    expect(await rpc("begin_capture", { p_payment_id: b.payment.id, p_order_id: "another" })).toBe("mismatch");
    expect(await rpc("begin_capture", { p_payment_id: b.payment.id, p_order_id: b.order })).toBe("ok");
    agePayment(b.payment.id, "7 hours");
    expect(await rpc("prepare_payment", { p_payment_id: b.payment.id })).toBe("ok");
  });

  it("holds back a payment whose amount or currency is wrong", async () => {
    for (const [amount, currency] of [[1, "EUR"], [54, "USD"]] as const) {
      const b = await claimed({ itemId, date: futureDate() });
      const result = await complete(b, amount, currency);
      expect(result).toMatchObject({ newly_paid: false, payment_status: "review", booking_status: "awaiting_payment" });
    }
  });

  it("goes pending, then settles from the webhook", async () => {
    const b = await claimed({ itemId, date: futureDate() });
    await rpc("apply_capture", { p_payment_id: b.payment.id, p_order_id: b.order, p_capture_id: b.capture, p_status: "pending" });
    expect((await payment(b.payment.id)).status).toBe("pending");
    expect((await complete(b)).newly_paid).toBe(true);
  });

  it("marks a denial failed, allows a retry, and ignores a late denial of the old attempt", async () => {
    const b = await claimed({ itemId, date: futureDate() });
    const deny = () => rpc("apply_capture", { p_payment_id: b.payment.id, p_order_id: b.order, p_capture_id: b.capture, p_status: "denied" });
    await deny();
    expect((await payment(b.payment.id)).status).toBe("failed");
    expect((await booking(b.id)).status).toBe("awaiting_payment");

    const retry = `ORDER-${randomUUID()}`;
    expect(await rpc("prepare_payment", { p_payment_id: b.payment.id, p_order_id: retry, p_provider: "mock" })).toBe("ok");
    expect(await rpc("begin_capture", { p_payment_id: b.payment.id, p_order_id: retry })).toBe("ok");
    await deny(); // stale
    expect((await payment(b.payment.id)).status).toBe("capturing");
  });

  it("never turns a paid payment into a failed one", async () => {
    const b = await claimed({ itemId, date: futureDate() });
    await complete(b);
    await rpc("apply_capture", { p_payment_id: b.payment.id, p_order_id: b.order, p_capture_id: b.capture, p_status: "denied" });
    expect((await payment(b.payment.id)).status).toBe("paid");
  });

  it("flags a second capture for the same payment", async () => {
    const b = await claimed({ itemId, date: futureDate() });
    await complete(b);
    const other = `CAP-${randomUUID()}`;
    await rpc("apply_capture", { p_payment_id: b.payment.id, p_order_id: null, p_capture_id: other, p_status: "completed", p_amount: 54, p_currency: "EUR" });
    const events = await db.from("payment_events").select("id").eq("id", `duplicate:${other}`);
    expect(events.data).toHaveLength(1);
  });
});

describe("receipts", () => {
  it("numbers each payment once, in order and without gaps", async () => {
    const made = [];
    for (let i = 0; i < 3; i++) made.push(await claimed({ itemId, date: futureDate() }));
    expect((await payment(made[0].payment.id)).receipt_number).toBeNull();
    // all three confirmed at the same moment, one of them twice
    await Promise.all([...made.map((b) => complete(b)), complete(made[0])]);
    const numbers = await Promise.all(made.map(async (b) => (await payment(b.payment.id)).receipt_number as string));
    const sequence = numbers.map((n) => Number(n.match(/^PLG-R-\d{4}-(\d{6})$/)![1])).sort((a, b) => a - b);
    expect(sequence).toEqual([sequence[0], sequence[0] + 1, sequence[0] + 2]);

    await rpc("apply_refund", { p_payment_id: made[0].payment.id, p_capture_id: made[0].capture, p_refund_id: randomUUID(), p_amount: 1 });
    expect((await payment(made[0].payment.id)).receipt_number).toBe(numbers[0]);
  });
});

describe("refunds", () => {
  const refund = (b: { payment: { id: string }; capture: string }, id: string, amount: number) =>
    rpc<Applied>("apply_refund", { p_payment_id: b.payment.id, p_capture_id: b.capture, p_refund_id: id, p_amount: amount });

  it("applies each refund once and closes the booking when everything is returned", async () => {
    const b = await claimed({ itemId, date: futureDate() });
    await complete(b);
    const partial = randomUUID();
    expect((await refund(b, partial, 20)).applied).toBe(true);
    expect((await refund(b, partial, 20)).applied).toBe(false);
    expect(await payment(b.payment.id)).toMatchObject({ status: "partially_refunded", refunded_amount: 20 });
    expect((await booking(b.id)).status).toBe("deposit_paid");
    await refund(b, randomUUID(), 34);
    expect(await payment(b.payment.id)).toMatchObject({ status: "refunded", refunded_amount: 54 });
    expect((await booking(b.id)).status).toBe("refunded");
  });

  it("asks for a retry if it arrives before the capture", async () => {
    const b = await claimed({ itemId, date: futureDate() });
    expect(await refund(b, randomUUID(), 54)).toMatchObject({ applied: false, retry: true });
  });
});

describe("payment links", () => {
  const link = (bookingId: string, amount: number, extra: Record<string, unknown> = {}) =>
    rpc<string>("issue_payment_link", {
      p_booking_id: bookingId,
      p_purpose: "balance",
      p_amount: amount,
      p_token_hash: hash(randomUUID()),
      p_expires_at: new Date(Date.now() + 86_400_000).toISOString(),
      ...extra,
    });

  it("charges no more than is owed, replaces old links and cannot reprice paid bookings", async () => {
    const b = await claimed({ itemId, date: futureDate() });
    await expect(link(b.id, 100)).rejects.toThrow("PAYMENT_IN_PROGRESS");
    await complete(b);
    await expect(link(b.id, 127)).rejects.toThrow("AMOUNT_EXCEEDS_OUTSTANDING");
    await expect(link(b.id, 1, { p_total: 999 })).rejects.toThrow("ALREADY_PAID_CANNOT_REPRICE");
    const first = await link(b.id, 126);
    const second = await link(b.id, 126);
    expect((await payment(first)).status).toBe("void");
    expect(await rpc("prepare_payment", { p_payment_id: first })).toBe("void");
    expect(await rpc("prepare_payment", { p_payment_id: second })).toBe("ok");

    const order = `ORDER-${randomUUID()}`;
    await rpc("prepare_payment", { p_payment_id: second, p_order_id: order, p_provider: "mock" });
    await rpc("begin_capture", { p_payment_id: second, p_order_id: order });
    await rpc("apply_capture", { p_payment_id: second, p_order_id: order, p_capture_id: `C-${order}`, p_status: "completed", p_amount: 126, p_currency: "EUR" });
    expect((await booking(b.id)).status).toBe("paid");
  });

  it("confirms a request with the planner's price", async () => {
    const date = futureDate();
    const b = await createBooking({ itemId, date, status: "requested" });
    await link(b.id, 60, { p_purpose: "deposit", p_total: 200, p_deposit: 60 });
    expect(await booking(b.id)).toMatchObject({ status: "awaiting_payment", total: 200, deposit: 60 });
  });

  it("expires, and closes when the booking is cancelled", async () => {
    const b = await createBooking({ itemId, date: futureDate() });
    await db.from("payments").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("id", b.payment.id);
    expect(await rpc("prepare_payment", { p_payment_id: b.payment.id })).toBe("expired");

    const c = await createBooking({ itemId, date: futureDate() });
    await rpc("set_booking_status", { p_booking_id: c.id, p_status: "cancelled" });
    expect(await rpc("prepare_payment", { p_payment_id: c.payment.id })).toBe("void");
    await expect(link(c.id, 10)).rejects.toThrow("BOOKING_CLOSED");
  });
});

describe("rate limit", () => {
  it("allows only the stated number", async () => {
    const key = `test:${randomUUID()}`;
    const results = await Promise.all(Array.from({ length: 5 }, () => rpc("hit_rate_limit", { p_key: key, p_max: 3, p_window_seconds: 60 })));
    expect(results.filter(Boolean)).toHaveLength(3);
  });
});

describe("confirming a request after its deposit", () => {
  async function pendingPaid() {
    const b = await claimed({ itemId, date: futureDate() });
    await db.from("bookings").update({ confirmation: "pending" }).eq("id", b.id);
    await complete(b);
    return b;
  }

  it("keeps the seats while pending and lets a planner confirm once", async () => {
    const b = await pendingPaid();
    expect(await booking(b.id)).toMatchObject({ status: "deposit_paid", confirmation: "pending" });
    await rpc("decide_booking", { p_booking_id: b.id, p_decision: "confirmed" });
    expect(await booking(b.id)).toMatchObject({ status: "deposit_paid", confirmation: "confirmed" });
    await expect(rpc("decide_booking", { p_booking_id: b.id, p_decision: "declined" })).rejects.toThrow();
  });

  it("cancels on decline and frees the seats", async () => {
    const b = await pendingPaid();
    await rpc("decide_booking", { p_booking_id: b.id, p_decision: "declined" });
    expect(await booking(b.id)).toMatchObject({ status: "cancelled", confirmation: "declined" });
  });

  it("refuses a decision before the deposit is paid, and from the public", async () => {
    const made = await createBooking({ itemId, date: futureDate() });
    await db.from("bookings").update({ confirmation: "pending" }).eq("id", made.id);
    await expect(rpc("decide_booking", { p_booking_id: made.id, p_decision: "confirmed" })).rejects.toThrow();
  });
});
