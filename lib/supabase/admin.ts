import "server-only";
import { createClient } from "@supabase/supabase-js";
import { required, supabaseUrl } from "@/lib/env";

/** Service-role client: bypasses RLS. Server only, and only after any permission check. */
export function adminDb() {
  return createClient(supabaseUrl(), required("SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
