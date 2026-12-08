"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { availabilitySchema, faqSchema, firstError, itemSchema } from "@/lib/admin/schemas";
import type { AdminState } from "@/lib/admin/state";
import { addDays, daysBetween } from "@/lib/dates";
import { adminDb } from "@/lib/supabase/admin";
import { CONTENT_TAG } from "@/lib/supabase/public";

const id = z.uuid();
const BUCKET = "item-images";
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
const MAX_BYTES = 5 * 1024 * 1024;

/** Show the change on the public site at once. */
function refresh() {
  revalidateTag(CONTENT_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}

function friendly(message: string): string {
  if (message.includes("items_slug_key")) return "Another item already uses this web address (slug).";
  if (message.includes("cannot be classified")) return "That class does not match the item type.";
  return message;
}

export async function saveItem(itemId: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const parsed = itemSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: firstError(parsed.error) };

  const db = adminDb();
  if (itemId === null) {
    const { data, error } = await db.from("items").insert(parsed.data).select("id").single();
    if (error) return { message: friendly(error.message) };
    refresh();
    redirect(`/admin/items/${data.id}`);
  }
  const { error } = await db.from("items").update(parsed.data).eq("id", id.parse(itemId));
  if (error) return { message: friendly(error.message) };
  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteItem(itemId: string): Promise<AdminState> {
  await requireAdmin();
  id.parse(itemId);
  const db = adminDb();
  const bookings = await db
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .or(`item_id.eq.${itemId},package_item_id.eq.${itemId}`);
  if (bookings.error) return { message: bookings.error.message };
  if (bookings.count) return { message: "This item has bookings, so it cannot be deleted. Unpublish it instead." };
  const images = await db.from("item_images").select("path").eq("item_id", itemId);
  const { error } = await db.from("items").delete().eq("id", itemId);
  if (error) return { message: error.message };
  if (images.data?.length) await db.storage.from(BUCKET).remove(images.data.map((i) => i.path));
  refresh();
  redirect("/admin/items");
}

/** Replaces the item's Signature Moments or add-ons with the ticked ones. */
export async function saveLinks(itemId: string, kind: "moments" | "addons", _: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  id.parse(itemId);
  const chosen = z.array(id).parse(form.getAll("link"));
  const table = kind === "moments" ? "item_moments" : "item_add_ons";
  const column = kind === "moments" ? "category_id" : "add_on_id";
  const db = adminDb();
  const removed = await db.from(table).delete().eq("item_id", itemId);
  if (removed.error) return { message: removed.error.message };
  if (chosen.length) {
    const { error } = await db.from(table).insert(chosen.map((v) => ({ item_id: itemId, [column]: v })));
    if (error) return { message: error.message };
  }
  refresh();
  return { ok: true, message: "Saved." };
}

export async function saveFaq(itemId: string, faqId: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  id.parse(itemId);
  const parsed = faqSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: firstError(parsed.error) };
  const db = adminDb();
  const { error } = faqId
    ? await db.from("faqs").update(parsed.data).eq("id", id.parse(faqId)).eq("item_id", itemId)
    : await db.from("faqs").insert({ ...parsed.data, item_id: itemId });
  if (error) return { message: error.message };
  refresh();
  return { ok: true, message: "Question saved." };
}

export async function deleteFaq(faqId: string): Promise<AdminState> {
  await requireAdmin();
  const { error } = await adminDb().from("faqs").delete().eq("id", id.parse(faqId));
  if (error) return { message: error.message };
  refresh();
  return { ok: true, message: "Question removed." };
}

export async function saveAvailability(itemId: string, _: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  id.parse(itemId);
  const parsed = availabilitySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: firstError(parsed.error) };
  const { from, to, capacity } = parsed.data;
  const days = daysBetween(from, to ?? from) + 1;
  if (days > 366) return { message: "Set at most one year at a time." };
  const entries = Array.from({ length: days }, (_, i) => ({ item_id: itemId, date: addDays(from, i), capacity }));
  const { error } = await adminDb().from("availability").upsert(entries, { onConflict: "item_id,date" });
  if (error) return { message: error.message };
  refresh();
  return { ok: true, message: `${days} ${days === 1 ? "date" : "dates"} ${capacity === 0 ? "blacked out" : "updated"}.` };
}

export async function deleteAvailability(availabilityId: string): Promise<AdminState> {
  await requireAdmin();
  const { error } = await adminDb().from("availability").delete().eq("id", id.parse(availabilityId));
  if (error) return { message: error.message };
  refresh();
  return { ok: true, message: "Date reopened." };
}

/** Step 1 of an upload: a one-time signed URL, so the file goes straight to storage. */
export async function createImageUpload(
  itemId: string,
  contentType: string,
  size: number,
): Promise<{ ok: true; path: string; token: string } | { ok: false; message: string }> {
  await requireAdmin();
  id.parse(itemId);
  const extension = TYPES[contentType];
  if (!extension) return { ok: false, message: "Use a JPEG, PNG, WebP or AVIF picture." };
  if (size > MAX_BYTES) return { ok: false, message: "Each picture must be 5 MB or smaller." };
  const path = `${itemId}/${randomUUID()}.${extension}`;
  const { data, error } = await adminDb().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error) return { ok: false, message: error.message };
  return { ok: true, path, token: data.token };
}

/** Step 2: record the uploaded picture. */
export async function registerImage(itemId: string, path: string, alt: string): Promise<AdminState> {
  await requireAdmin();
  id.parse(itemId);
  const description = alt.trim().slice(0, 300);
  if (!description) return { message: "Describe the picture (alt text)." };
  if (!new RegExp(`^${itemId}/[0-9a-f-]{36}\\.(jpg|png|webp|avif)$`).test(path)) return { message: "Unexpected file path." };
  const db = adminDb();
  const exists = await db.storage.from(BUCKET).exists(path);
  if (!exists.data) return { message: "The upload did not arrive. Please try again." };
  const last = await db.from("item_images").select("sort_order").eq("item_id", itemId).order("sort_order", { ascending: false }).limit(1);
  const { error } = await db
    .from("item_images")
    .insert({ item_id: itemId, path, alt: description, sort_order: (last.data?.[0]?.sort_order ?? 0) + 1 });
  if (error) return { message: error.message };
  refresh();
  return { ok: true, message: "Picture added." };
}

export async function updateImage(imageId: string, _: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const parsed = z
    .object({ alt: z.string().trim().min(1, "Describe the picture").max(300), sort_order: z.coerce.number().int().min(0).max(100000) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: firstError(parsed.error) };
  const { error } = await adminDb().from("item_images").update(parsed.data).eq("id", id.parse(imageId));
  if (error) return { message: error.message };
  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteImage(imageId: string): Promise<AdminState> {
  await requireAdmin();
  const db = adminDb();
  const { data, error } = await db.from("item_images").delete().eq("id", id.parse(imageId)).select("path").single();
  if (error) return { message: error.message };
  await db.storage.from(BUCKET).remove([data.path]);
  refresh();
  return { ok: true, message: "Picture removed." };
}
