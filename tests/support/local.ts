// Shared by the database and browser tests. They create and change data, so they
// refuse to run against anything but a local Supabase.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!["127.0.0.1", "localhost"].includes(URL_ ? new URL(URL_).hostname : "")) {
  throw new Error("These tests only run against a local Supabase (npm run db:start).");
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const service = () => createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY!, options);
export const anon = () => createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, options);

export const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** A date far enough ahead, and random so that runs do not collide. */
export function futureDate(min = 30, spread = 3000): string {
  const days = min + Math.floor(Math.random() * spread);
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/** Makes a payment look untouched for a while (a trigger stops the API doing this). */
export function agePayment(id: string, interval: string) {
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^\d+ (seconds|hours)$/.test(interval)) throw new Error("bad arguments");
  const container = execFileSync("docker", ["ps", "--filter", "name=supabase_db_", "--format", "{{.Names}}"]).toString().split("\n")[0];
  const sql = `set session_replication_role = replica; update public.payments set updated_at = now() - interval '${interval}' where id = '${id}';`;
  execFileSync("docker", ["exec", container, "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-c", sql]);
}

type Fixture = {
  title: string;
  sub: string;
  price: number;
  unit: "per_person" | "per_group" | "per_transfer";
  request?: boolean;
  max?: number;
};

/**
 * The real catalogue is still TBC (no prices, nothing payable), so payment tests
 * bring their own priced activities. Their slugs start with "fx-".
 */
export const FIXTURES: Record<string, Fixture> = {
  "fx-hike": { title: "Fixture Hike", sub: "nature-adventure", price: 90, unit: "per_person", max: 8 },
  "fx-tasting": { title: "Fixture Tasting", sub: "private-journeys", price: 60, unit: "per_person" },
  "fx-snorkel": { title: "Fixture Snorkel", sub: "beneath-the-surface", price: 55, unit: "per_person" },
  "fx-charter": { title: "Fixture Charter", sub: "beneath-the-surface", price: 1140, unit: "per_group", request: true, max: 6 },
  "fx-cruise": { title: "Fixture Cruise", sub: "cruises-charters", price: 600, unit: "per_group", max: 8 },
  "fx-thrill": { title: "Fixture Thrill", sub: "thrills-on-the-water", price: 50, unit: "per_person" },
  "fx-service": { title: "Fixture Service", sub: "services", price: 65, unit: "per_transfer" },
};

export async function ensureFixtures(slugs: string[]) {
  const db = service();
  for (const slug of slugs) {
    const f = FIXTURES[slug];
    const { data: sub, error: subError } = await db.from("categories").select("id, parent_id, kind").eq("slug", f.sub).single();
    if (subError) throw subError;
    const { error } = await db.from("items").upsert(
      {
        type: sub.kind === "services" ? "service" : "activity",
        slug,
        title: f.title,
        summary: "A test fixture.",
        category_id: sub.parent_id ?? sub.id,
        subcategory_id: sub.parent_id ? sub.id : null,
        price: f.price,
        price_unit: f.unit,
        max_guests: f.max ?? null,
        request_only: f.request ?? false,
        area: "east",
        sort_order: 900,
        is_published: true,
      },
      { onConflict: "slug" },
    );
    if (error) throw error;
    // Bookings and blackouts left by earlier runs would collide with randomly chosen dates.
    // (Local test database only: this file refuses to run against anything else.)
    const item = await itemBySlug(slug);
    const old = await db.from("bookings").delete().or(`item_id.eq.${item.id},package_item_id.eq.${item.id}`);
    if (old.error) throw old.error;
    await db.from("availability").delete().eq("item_id", item.id);
  }
  if (slugs.includes("fx-hike")) {
    const addOn = await db
      .from("add_ons")
      .upsert({ slug: "fx-photographer", name: "Fixture Photographer", price: 150, price_unit: "per_booking", is_published: true }, { onConflict: "slug" })
      .select("id")
      .single();
    if (addOn.error) throw addOn.error;
    const item = await itemBySlug("fx-hike");
    await db.from("item_add_ons").upsert({ item_id: item.id, add_on_id: addOn.data.id });
  }
}

/** Unpublish rather than delete: test bookings point at them. */
export async function hideFixtures(slugs = Object.keys(FIXTURES)) {
  await service().from("items").update({ is_published: false }).in("slug", slugs);
}

export async function itemBySlug(slug: string) {
  const { data, error } = await service().from("items").select("*").eq("slug", slug).single();
  if (error) throw error;
  return data;
}

export type NewBooking = { itemId: string; date: string; guests?: number; total?: number; amount?: number; status?: string };

/** Creates a booking the way the site does, with its first payment. */
export async function createBooking({ itemId, date, guests = 2, total = 180, amount = 54, status = "awaiting_payment" }: NewBooking) {
  const token = randomBytes(32).toString("base64url");
  const { data, error } = await service().rpc("create_booking", {
    p: {
      item_id: itemId,
      reference: `T-${randomUUID().slice(0, 12)}`,
      date,
      guests,
      total,
      deposit: amount,
      status,
      contact: { name: "Test Guest", email: `guest-${randomUUID().slice(0, 8)}@example.test` },
      payment: { purpose: "deposit", amount, token_hash: hash(token), expires_at: new Date(Date.now() + 1_800_000).toISOString() },
    },
  });
  if (error) throw new Error(error.message);
  const payment = await service().from("payments").select("*").eq("booking_id", data).maybeSingle();
  return { id: data as string, token, payment: payment.data! };
}
