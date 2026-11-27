"use server";

import { redirect } from "next/navigation";
import { isAllowedAdmin } from "@/lib/admin/allow-list";
import type { AdminState } from "@/lib/admin/state";
import { sessionClient } from "@/lib/supabase/session";

export async function signIn(_: AdminState, form: FormData): Promise<AdminState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const failed = { message: "Sign-in failed. Check the email and password." };
  // Same answer for every failure, so the allow-list cannot be probed.
  if (!isAllowedAdmin(email)) return failed;
  const supabase = await sessionClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return failed;
  redirect("/admin");
}

export async function signOut() {
  const supabase = await sessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
