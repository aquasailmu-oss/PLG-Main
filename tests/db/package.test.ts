import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ensureFixtures, futureDate, hash, hideFixtures, itemBySlug, service } from "../support/local";

const db = service();
const SLUGS = ["fx-cruise", "fx-thrill", "fx-snorkel"];
let cruise = "";
let thrill = "";
let other = "";

beforeAll(async () => {
  await ensureFixtures(SLUGS);
  [cruise, thrill, other] = await Promise.all(SLUGS.map(async (s) => (await itemBySlug(s)).id));
});
afterAll(() => hideFixtures(SLUGS));

const book = (itemId: string, date: string, packageId?: string) =>
  db.rpc("create_booking", {
    p: {
      item_id: itemId,
      package_item_id: packageId,
      reference: `T-${randomUUID().slice(0, 12)}`,
      date,
      guests: 2,
      total: 700,
      deposit: 210,
      status: "awaiting_payment",
      contact: { name: "Test", email: `p-${randomUUID().slice(0, 8)}@example.test` },
      payment: {
        purpose: "deposit",
        amount: 210,
        token_hash: hash(randomBytes(32).toString("base64url")),
        expires_at: new Date(Date.now() + 1_800_000).toISOString(),
      },
    },
  });

const capacity = (itemId: string, date: string, seats: number) =>
  db.from("availability").upsert({ item_id: itemId, date, capacity: seats }, { onConflict: "item_id,date" });

describe("package bookings", () => {
  it("takes seats on both activities", async () => {
    const date = futureDate();
    await capacity(thrill, date, 2);
    expect((await book(cruise, date, thrill)).error).toBeNull();
    // The thrill is now full, for packages and on its own.
    expect((await book(thrill, date)).error?.message).toContain("SOLD_OUT");
    expect((await book(cruise, date, thrill)).error?.message).toContain("SOLD_OUT");
    expect((await book(cruise, date)).error).toBeNull();
  });

  it("only pairs a cruise with a thrill on the water", async () => {
    const date = futureDate();
    expect((await book(cruise, date, other)).error?.message).toContain("ITEM_UNAVAILABLE");
    expect((await book(thrill, date, cruise)).error?.message).toContain("ITEM_UNAVAILABLE");
  });

  it("refuses anything marked coming soon", async () => {
    await db.from("items").update({ status: "coming_soon" }).eq("id", thrill);
    expect((await book(thrill, futureDate())).error?.message).toContain("ITEM_UNAVAILABLE");
    expect((await book(cruise, futureDate(), thrill)).error?.message).toContain("ITEM_UNAVAILABLE");
    await db.from("items").update({ status: "live" }).eq("id", thrill);
  });

  it("keeps one discount rule that is complete or TBC", async () => {
    expect((await db.from("package_rules").select("*")).data).toHaveLength(1);
    const half = await db.from("package_rules").update({ discount_type: "percent", discount_value: null }).eq("id", true);
    expect(half.error).not.toBeNull();
    const tooMuch = await db.from("package_rules").update({ discount_type: "percent", discount_value: 100 }).eq("id", true);
    expect(tooMuch.error).not.toBeNull();
  });
});

describe("one order", () => {
  it("saves the bill and journeys with the booking, or nothing at all", async () => {
    const payload = (guest: Record<string, unknown>) => ({
      item_id: cruise,
      reference: `T-${randomUUID().slice(0, 12)}`,
      date: futureDate(),
      guests: 2,
      status: "requested",
      contact: { name: "Test", email: `o-${randomUUID().slice(0, 8)}@example.test` },
      guest,
      lines: [{ kind: "transport", label: "Private transport", amount: null }],
      transport: { pickup: { place: "Belle Mare" } },
      airport: null,
    });
    const saved = await db.rpc("create_order", { p: payload({ full_name: "T", id_number: "A12345", age: 30, gender: "other" }) });
    expect(saved.error).toBeNull();
    const row = await db.from("bookings").select("lines, transport, airport").eq("id", saved.data).single();
    expect(row.data).toMatchObject({ transport: { pickup: { place: "Belle Mare" } }, airport: null });
    expect(row.data!.lines).toHaveLength(1);

    const bad = payload({ full_name: "T", id_number: "A12345", age: 999, gender: "other" });
    expect((await db.rpc("create_order", { p: bad })).error).not.toBeNull();
    expect((await db.from("bookings").select("id").eq("reference", bad.reference)).data).toEqual([]);
  });
});
