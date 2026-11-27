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
export function futureDate(min = 30, spread = 700): string {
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
