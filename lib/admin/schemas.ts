import { z } from "zod";
import { isIsoDate } from "@/lib/dates";
import { parseYouTubeId } from "@/lib/youtube";

const text = (max: number) => z.string().trim().max(max);
const emptyToNull = (max: number) => text(max).transform((v) => v || null);
const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lower-case letters, numbers and hyphens");
const checkbox = z
  .literal("on")
  .optional()
  .transform((v) => v === "on");
const price = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : Number(v)))
  .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 10_000_000), "Enter a price, or leave empty");
const optionalDate = z
  .string()
  .transform((v) => v || null)
  .refine((v) => v === null || isIsoDate(v), "Enter a date");
const lines = text(5000).transform((v) =>
  v
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean),
);
const sortOrder = z.coerce.number().int().min(0).max(100000);

export const itemSchema = z
  .object({
    type: z.enum(["activity", "service", "stay", "vehicle"]),
    title: text(160).min(1, "Give it a title"),
    slug,
    category_id: z.uuid("Choose a class"),
    summary: text(300),
    description: text(10000),
    price,
    price_unit: z
      .enum(["", "per_person", "per_group", "per_transfer", "per_day", "per_night", "per_hour"])
      .transform((v) => v || null),
    subcategory_id: z.union([z.literal(""), z.uuid()]).transform((v) => v || null),
    status: z.enum(["live", "coming_soon"]),
    // Booking mode: "" = TBC, "false" = instant book, "true" = request to book.
    request_only: z.enum(["", "true", "false"]).transform((v) => (v === "" ? null : v === "true")),
    duration: emptyToNull(80),
    max_guests: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : Number(v)))
      .refine((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 500), "A whole number from 1 to 500"),
    youtube_url: emptyToNull(300).refine((v) => v === null || parseYouTubeId(v) !== null, "This is not a valid YouTube link"),
    inclusions: lines,
    exclusions: lines,
    location_name: emptyToNull(160),
    area: z
      .enum(["", "north", "north-west", "west", "south-west", "le-morne", "south-east", "east", "central"])
      .transform((v) => v || null),
    sort_order: sortOrder,
    is_published: checkbox,
    enquiry_only: checkbox,
    is_placeholder: checkbox,
  })
  // Fixed rules: stays are enquiries; vehicles are never paid instantly.
  .transform((v) => ({
    ...v,
    enquiry_only: v.type === "stay" ? true : v.enquiry_only,
    request_only: v.type === "vehicle" && !v.enquiry_only ? true : v.request_only,
  }));

export const faqSchema = z.object({
  question: text(300).min(1, "Write the question"),
  answer: text(3000).min(1, "Write the answer"),
  sort_order: sortOrder,
});

export const availabilitySchema = z
  .object({
    from: z.string().refine(isIsoDate, "Choose a date"),
    to: optionalDate,
    capacity: z.coerce.number().int().min(0).max(10000),
  })
  .refine((v) => !v.to || v.to >= v.from, { message: "The end date cannot be before the start date", path: ["to"] });

export const offerSchema = z
  .object({
    item_id: z.uuid("Choose an item"),
    headline: text(160).min(1, "Write a headline"),
    description: text(600),
    badge: emptyToNull(40),
    price_from: price,
    valid_from: optionalDate,
    valid_to: optionalDate,
    sort_order: sortOrder,
    is_published: checkbox,
    is_placeholder: checkbox,
  })
  .refine((v) => !v.valid_from || !v.valid_to || v.valid_to >= v.valid_from, {
    message: "The offer cannot end before it starts",
    path: ["valid_to"],
  });

export const packageSchema = z
  .object({ discount_type: z.enum(["", "percent", "fixed"]).transform((v) => v || null), discount_value: price })
  .refine((v) => (v.discount_type === null) === (v.discount_value === null), {
    message: "Choose a type and enter a value, or leave both empty (TBC)",
    path: ["discount_value"],
  })
  .refine((v) => v.discount_value === null || v.discount_value > 0, { message: "Enter more than 0", path: ["discount_value"] })
  .refine((v) => v.discount_type !== "percent" || (v.discount_value ?? 0) < 100, {
    message: "A percentage must be under 100",
    path: ["discount_value"],
  });

export const addOnSchema = z.object({
  name: text(120).min(1, "Give it a name"),
  slug,
  description: text(600),
  price, // empty = TBC
  price_unit: z.enum(["", "per_booking", "per_person"]).transform((v) => v || null),
  sort_order: sortOrder,
  is_published: checkbox,
  is_placeholder: checkbox,
});

export const firstError = (error: z.ZodError) => {
  const issue = error.issues[0];
  return `${String(issue.path[0] ?? "Form").replace(/_/g, " ")}: ${issue.message}`;
};
