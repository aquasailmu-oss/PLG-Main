"use server";

import { redirect } from "next/navigation";
import { createBooking } from "@/lib/booking/create";
import { notifyEnquiry } from "@/lib/email/notify";
import { fieldErrors, textValues, type FormState } from "@/lib/forms";
import { allowRequest } from "@/lib/rate-limit";
import { adminDb } from "@/lib/supabase/admin";
import { checkoutSchema, enquirySchema, launchSchema, readSelection } from "@/lib/validation";

const BUSY = "Too many requests from your connection. Please try again later, or speak to a planner.";

/** Cart: the selection travels as a query string; contact details come from the form. */
export async function submitBooking(selectionQuery: string, _: FormState, form: FormData): Promise<FormState> {
  const values = textValues(form);
  if (values.website) return { ok: false, message: "Your request could not be sent." }; // honeypot

  const selection = readSelection(new URLSearchParams(selectionQuery));
  if (!selection.success) {
    return { message: "Your selection is incomplete or out of date. Please choose again.", values };
  }
  const details = checkoutSchema.safeParse(values);
  if (!details.success) return { errors: fieldErrors(details.error), message: "Please check the form.", values };
  if (!(await allowRequest("booking", 10))) return { message: BUSY, values };

  const { name, email, phone, idNumber, age, gender, hotel, notes } = details.data;
  const result = await createBooking(selection.data, {
    contact: { name, email, phone },
    guest: { full_name: name, id_number: idNumber, age, gender },
    hotel,
    notes,
  });
  if (!result.ok) return { message: result.message, values };
  redirect(result.kind === "pay" ? `/checkout/${result.token}` : `/booking/requested?ref=${result.reference}`);
}

/** The contact form. */
export async function submitEnquiry(_: FormState, form: FormData): Promise<FormState> {
  const values = textValues(form);
  const thanks: FormState = { ok: true, message: "Thank you. Your message is with a planner, who will reply by email." };
  if (values.website) return thanks; // honeypot: say nothing useful to bots

  const parsed = enquirySchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please check the form.", values };
  if (!(await allowRequest("enquiry", 8))) return { message: BUSY, values };

  const { name, email, phone, item, dateFrom, dateTo, guests, message } = parsed.data;
  const db = adminDb();
  let itemRow: { id: string; title: string } | null = null;
  if (item) {
    const found = await db.from("items").select("id, title").eq("slug", item).eq("is_published", true).maybeSingle();
    itemRow = found.data;
  }

  await db.from("customers").upsert({ email, name, phone }, { onConflict: "email", ignoreDuplicates: true });
  const customer = await db.from("customers").select("id").eq("email", email).single();

  const enquiry = {
    kind: itemRow ? ("item" as const) : ("contact" as const),
    item_id: itemRow?.id ?? null,
    contact: { name, email, phone },
    date_from: dateFrom ?? null,
    date_to: dateTo ?? null,
    guests: guests ?? null,
    message,
  };
  const { error } = await db.from("enquiries").insert({ ...enquiry, customer_id: customer.data?.id ?? null });
  if (error) {
    console.error("[enquiry]", error.message);
    return { message: "We could not send that just now. Please try again, or speak to a planner.", values };
  }
  await notifyEnquiry(enquiry, itemRow?.title);
  return thanks;
}

/** Launch news for Stays: one address, one purpose. Asking twice changes nothing. */
export async function subscribeLaunch(_: FormState, form: FormData): Promise<FormState> {
  const values = textValues(form);
  const done: FormState = { ok: true, message: "Thank you. We will email you once, when stays launch." };
  if (values.website) return done; // honeypot

  const parsed = launchSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Please check the form.", values };
  if (!(await allowRequest("launch", 5))) return { message: BUSY, values };

  const { error } = await adminDb()
    .from("launch_signups")
    .upsert({ email: parsed.data.email, topic: "stays" }, { onConflict: "email,topic", ignoreDuplicates: true });
  if (error) {
    console.error("[launch signup]", error.message);
    return { message: "We could not save that just now. Please try again.", values };
  }
  return done;
}
