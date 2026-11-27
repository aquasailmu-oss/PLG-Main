import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { adminDb } from "./supabase/admin";

/** Per-visitor limit on public forms. The address is hashed before it is stored. */
export async function allowRequest(action: string, max: number, windowSeconds = 3600): Promise<boolean> {
  const h = await headers();
  // On Vercel these headers are set by the platform.
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = Number(process.env.RATE_LIMIT_MULTIPLIER || 1);
  const key = `${action}:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
  const { data, error } = await adminDb().rpc("hit_rate_limit", {
    p_key: key,
    p_max: Math.ceil(max * limit),
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(`hit_rate_limit: ${error.message}`);
  return data === true;
}
