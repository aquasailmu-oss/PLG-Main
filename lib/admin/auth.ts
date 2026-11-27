import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { sessionClient } from "@/lib/supabase/session";
import { isAllowedAdmin } from "./allow-list";

export const getAdmin = cache(async () => {
  const supabase = await sessionClient();
  // getUser() checks the token with the auth server; cookies alone are not trusted.
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  return user && user.email_confirmed_at && isAllowedAdmin(user.email) ? user : null;
});

/** Call first in every admin page AND every admin action: actions are public endpoints. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
