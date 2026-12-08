import { z } from "zod";
import { isIsoDate, todayInMauritius } from "./dates";
import { GENDERS } from "./guest";
import { internationalNumber } from "./phone";

const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) => text(max).optional().transform((v) => v || undefined);

const date = z.string().refine(isIsoDate, "Choose a date");
const futureDate = date.refine((v) => v >= todayInMauritius(), "The date cannot be in the past");
const optionalDate = z
  .string()
  .optional()
  .transform((v) => v || undefined)
  .refine((v) => v === undefined || isIsoDate(v), "Choose a date");
const time = z
  .string()
  .optional()
  .transform((v) => v || undefined)
  .refine((v) => v === undefined || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Use HH:MM");

export const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export const contactSchema = z.object({
  name: text(120).min(2, "Tell us your name"),
  email: z.email("Enter a valid email address").max(200).transform((v) => v.toLowerCase()),
  phone: optional(40),
});

/** What a guest chooses on a details page. Note: no price anywhere. */
export const selectionSchema = z
  .object({
    item: slug,
    date: futureDate,
    endDate: optionalDate,
    guests: z.coerce.number().int().min(1, "At least one guest").max(500),
    addons: z.array(slug).max(20).default([]),
    package: z.string().optional().transform((v) => v || undefined).pipe(slug.optional()),
    vehicle: z.string().optional().transform((v) => v || undefined).pipe(slug.optional()),
    vehicleHotel: optional(200),
    vehicleFrom: optionalDate,
    vehicleTo: optionalDate,
    vehicleTime: time,
    vehicleNotes: optional(500),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (v.endDate && v.endDate < v.date) issue("endDate", "The end date cannot be before the start date");
    if (v.vehicle) {
      const from = v.vehicleFrom ?? v.date;
      const to = v.vehicleTo ?? from;
      if (!v.vehicleHotel || v.vehicleHotel.length < 2) issue("vehicleHotel", "Tell us where you are staying");
      if (from < todayInMauritius()) issue("vehicleFrom", "The vehicle date cannot be in the past");
      if (to < from) issue("vehicleTo", "The vehicle end date cannot be before the start date");
    }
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
  const get = (k: string) => params.get(k) ?? undefined;
  return selectionSchema.safeParse({
    item: get("item"),
    date: get("date"),
    endDate: get("endDate"),
    guests: get("guests"),
    addons: [...new Set(params.getAll("addons"))],
    package: get("package"),
    vehicle: get("vehicle"),
    vehicleHotel: get("vehicleHotel"),
    vehicleFrom: get("vehicleFrom"),
    vehicleTo: get("vehicleTo"),
    vehicleTime: get("vehicleTime"),
    vehicleNotes: get("vehicleNotes"),
  });
}
