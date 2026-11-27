import "server-only";
import { adminDb } from "@/lib/supabase/admin";

/** Unwraps a Supabase response; admin pages show the error boundary on failure. */
export async function rows<T>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as T;
}

export const db = adminDb;
