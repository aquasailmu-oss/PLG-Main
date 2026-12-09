import { z } from "zod";
import { isIsoDate, todayInMauritius } from "./dates";
import { GENDERS } from "./guest";
import { internationalNumber } from "./phone";
import { AIRPORT_SLUG } from "./transport/config";
import { parseTransport, readTransportFields, type TransportFields } from "./transport/selection";

const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) => text(max).optional().transform((v) => v || undefined);

const date = z.string().refine(isIsoDate, "Choose a date");
const futureDate = date.refine((v) => v >= todayInMauritius(), "The date cannot be in the past");
const optionalDate = z
  .string()
  .optional()
  .transform((v) => v || undefined)
  .refine((v) => v === undefined || isIsoDate(v), "Choose a date");
export const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export const contactSchema = z.object({
  name: text(120).min(2, "Tell us your name"),
  email: z.email("Enter a valid email address").max(200).transform((v) => v.toLowerCase()),
  phone: optional(40),
});

/** What a guest chooses on a details page or in the cart. Note: no price anywhere. */
export const selectionSchema = z
  .object({
    item: slug,
    date: futureDate.optional(),
    endDate: optionalDate,
    guests: z.coerce.number().int().min(1, "At least one guest").max(500).optional(),
    addons: z.array(slug).max(20).default([]),
    package: z.string().optional().transform((v) => v || undefined).pipe(slug.optional()),
    fields: z.record(z.string(), z.string().max(300)).default({}),
  })
  .transform((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (v.endDate && v.date && v.endDate < v.date) issue("endDate", "The end date cannot be before the start date");
    const { transport, airport } = parseTransport(v.fields as TransportFields, v.guests, issue);

    // A transfer booked on its own takes its date and party from the transfer.
    const own = v.item === AIRPORT_SLUG;
    if (own && !airport) issue("airport", "Choose arrival, departure or return");
    const date = own ? (airport?.arrival ?? airport?.departure)?.at.slice(0, 10) : v.date;
    const guests = own ? airport?.guests : v.guests;
    if (!own && !date) issue("date", "Choose a date");
    if (!own && !guests) issue("guests", "At least one guest");

    return {
      item: v.item,
      date: date ?? "",
      endDate: v.endDate,
      guests: guests ?? 0,
      addons: v.addons,
      package: v.package,
      transport: own ? undefined : transport,
      airport,
    };
  });

export type Selection = z.infer<typeof selectionSchema>;

/** Details of the person booking. All identification fields are required. */
export const checkoutSchema = z
  .object({
    name: text(120).min(3, "Enter your full name"),
    email: contactSchema.shape.email,
    phoneCountry: z.string().min(2, "Choose the country code"),
    phoneNumber: text(30).min(4, "Enter your contact number"),
    idNumber: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9][A-Z0-9 /-]{4,29}$/, "Enter your NIC or passport number")),
    age: z.coerce.number("Enter your age").int("Enter your age").min(1, "Enter your age").max(120, "Enter your age"),
    gender: z.enum(GENDERS.map(([value]) => value), { error: "Choose an option" }),
    hotel: optional(200),
    notes: optional(1000),
    accept: z.literal("on", { error: "Please accept the terms and cancellation policy" }),
  })
  .transform((v, ctx) => {
    const phone = internationalNumber(v.phoneCountry, v.phoneNumber);
    if (!phone) {
      ctx.addIssue({ code: "custom", path: ["phoneNumber"], message: "Check the number and the country code" });
      return z.NEVER;
    }
    return { ...v, phone };
  });

export const launchSchema = z.object({ email: contactSchema.shape.email });

export const enquirySchema = contactSchema
  .extend({
    item: z.string().optional().transform((v) => v || undefined).pipe(slug.optional()),
    dateFrom: optionalDate,
    dateTo: optionalDate,
    guests: z.preprocess((v) => (v === "" || v === undefined ? undefined : v), z.coerce.number().int().min(1).max(500).optional()),
    message: text(3000).min(5, "Tell us a little about what you would like"),
  })
  .refine((v) => !v.dateFrom || !v.dateTo || v.dateTo >= v.dateFrom, {
    path: ["dateTo"],
    message: "The end date cannot be before the start date",
  });

/** Reads a selection from a query string or form. */
export function readSelection(params: URLSearchParams) {
  const get = (k: string) => params.get(k) || undefined;
  return selectionSchema.safeParse({
    item: get("item"),
    date: get("date"),
    endDate: get("endDate"),
    guests: get("guests"),
    addons: [...new Set(params.getAll("addons"))],
    package: get("package"),
    fields: readTransportFields(params),
  });
}
