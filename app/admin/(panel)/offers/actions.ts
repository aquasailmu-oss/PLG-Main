"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { addOnSchema, firstError, offerSchema, packageSchema } from "@/lib/admin/schemas";
import type { AdminState } from "@/lib/admin/state";
import { adminDb } from "@/lib/supabase/admin";
import { CONTENT_TAG } from "@/lib/supabase/public";

function refresh() {
  revalidateTag(CONTENT_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}

const TABLES = { offers: offerSchema, add_ons: addOnSchema } as const;
type Table = keyof typeof TABLES;

/** Create (rowId null) or update an offer or add-on. */
export async function saveRow(table: Table, rowId: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const schema = TABLES[z.enum(["offers", "add_ons"]).parse(table)];
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: firstError(parsed.error) };
  const db = adminDb();
  const values: Record<string, unknown> = parsed.data; // validated above, per table
  const { error } = rowId
    ? await db.from(table).update(values).eq("id", z.uuid().parse(rowId))
    : await db.from(table).insert(values);
  if (error) return { message: error.message.includes("add_ons_slug_key") ? "That slug is already used." : error.message };
  refresh();
  return { ok: true, message: "Saved." };
}

/** The package discount, held in one row. Leaving it empty means TBC: no saving is shown. */
export async function savePackageRule(_: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const parsed = packageSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: firstError(parsed.error) };
  const { error } = await adminDb().from("package_rules").update(parsed.data).eq("id", true);
  if (error) return { message: error.message };
  refresh();
  return {
    ok: true,
    message: parsed.data.discount_type ? "Saved. The saving now shows on the site." : "Saved as TBC. No saving is shown.",
  };
}

export async function deleteRow(table: Table, rowId: string): Promise<AdminState> {
  await requireAdmin();
  const { error } = await adminDb()
    .from(z.enum(["offers", "add_ons"]).parse(table))
    .delete()
    .eq("id", z.uuid().parse(rowId));
  if (error) return { message: error.message };
  refresh();
  return { ok: true, message: "Removed." };
}
