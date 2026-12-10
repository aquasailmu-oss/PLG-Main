import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anon, createBooking, ensureFixtures, futureDate, hideFixtures, itemBySlug, service } from "../support/local";

const PRIVATE = ["launch_signups", "booking_guests", "receipt_counters", "customers", "bookings", "payments", "payment_events", "enquiries", "rate_limits"];
let itemId = "";
let hiddenId = "";
const userEmail = `intruder-${randomUUID().slice(0, 8)}@example.test`;
const password = randomUUID();
let userId = "";

beforeAll(async () => {
  await ensureFixtures(["fx-hike"]);
  const item = await itemBySlug("fx-hike");
  itemId = item.id;
  await createBooking({ itemId, date: futureDate() });
  const hidden = await service()
    .from("items")
    .insert({ type: "activity", slug: `hidden-${randomUUID().slice(0, 8)}`, title: "Hidden", category_id: item.category_id })
    .select("id")
    .single();
  hiddenId = hidden.data!.id;
  await service().from("faqs").insert({ item_id: hiddenId, question: "q", answer: "a" });
  userId = (await service().auth.admin.createUser({ email: userEmail, password, email_confirm: true })).data.user!.id;
});

afterAll(async () => {
  await service().from("items").delete().eq("id", hiddenId);
  await service().auth.admin.deleteUser(userId);
  await hideFixtures(["fx-hike"]);
});

async function signedIn() {
  const client = anon();
  const { error } = await client.auth.signInWithPassword({ email: userEmail, password });
  if (error) throw error;
  return client;
}

describe.each([
  ["anonymous visitor", async () => anon()],
  ["signed-in non-admin", signedIn],
])("row level security: %s", (_, make) => {
  it("reads published content only", async () => {
    const client = await make();
    const published = await client.from("items").select("id").eq("id", itemId);
    expect(published.data).toHaveLength(1);
    expect((await client.from("items").select("id").eq("id", hiddenId)).data).toEqual([]);
    expect((await client.from("faqs").select("id").eq("item_id", hiddenId)).data).toEqual([]);
  });

  it.each(PRIVATE)("cannot read %s", async (table) => {
    const client = await make();
    const { data, error } = await client.from(table).select("*").limit(1);
    expect(error !== null || data?.length === 0).toBe(true);
  });

  it("cannot write bookings, payments or content", async () => {
    const client = await make();
    const attempts = await Promise.all([
      client.from("bookings").update({ status: "paid" }).neq("id", randomUUID()),
      client.from("payments").update({ status: "paid" }).neq("id", randomUUID()),
      client.from("payments").insert({ booking_id: randomUUID(), purpose: "full", amount: 1, token_hash: "x", expires_at: new Date().toISOString() }),
      client.from("items").update({ price: 1 }).eq("id", itemId),
      client.from("items").delete().eq("id", itemId),
      client.from("package_rules").update({ discount_type: "percent", discount_value: 99 }).eq("id", true),
      client.from("availability").insert({ item_id: itemId, date: futureDate(), capacity: 0 }),
    ]);
    for (const attempt of attempts) expect(attempt.error).not.toBeNull();
  });

  it.each([
    ["create_booking", { p: {} }],
    ["create_order", { p: {} }],
    ["apply_capture", { p_payment_id: randomUUID(), p_order_id: "o", p_capture_id: "c", p_status: "completed" }],
    ["apply_refund", { p_payment_id: randomUUID(), p_capture_id: "c", p_refund_id: "r", p_amount: 1 }],
    ["set_booking_status", { p_booking_id: randomUUID(), p_status: "paid" }],
    ["decide_booking", { p_booking_id: randomUUID(), p_decision: "confirmed" }],
    ["issue_payment_link", { p_booking_id: randomUUID(), p_purpose: "full", p_amount: 1, p_token_hash: "x", p_expires_at: new Date().toISOString() }],
    ["hit_rate_limit", { p_key: "k", p_max: 1, p_window_seconds: 1 }],
  ])("cannot call %s", async (name, args) => {
    const client = await make();
    const { error } = await client.rpc(name, args);
    expect(error?.code).toBe("42501"); // permission denied
  });

  it("cannot upload pictures", async () => {
    const client = await make();
    const { error } = await client.storage.from("item-images").upload(`${itemId}/${randomUUID()}.png`, new Blob(["x"], { type: "image/png" }));
    expect(error).not.toBeNull();
  });
});

describe("accounts and structure", () => {
  it("does not let the public sign up", async () => {
    const { data, error } = await anon().auth.signUp({ email: `new-${randomUUID()}@example.test`, password: randomUUID() });
    expect(error).not.toBeNull();
    expect(data.user).toBeNull();
  });

  it("keeps each item in a class matching its type", async () => {
    const stays = await service().from("categories").select("id").eq("slug", "stays").single();
    const { error } = await service()
      .from("items")
      .insert({ type: "activity", slug: `wrong-${randomUUID().slice(0, 8)}`, title: "Wrong", category_id: stays.data!.id });
    expect(error?.message).toContain("cannot be classified");
  });
});
