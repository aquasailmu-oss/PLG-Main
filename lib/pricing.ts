import { addDays, daysBetween } from "./dates";
import { fromCents, toCents } from "./money";
import type { AddOn, BookingAddOn, Item, PaymentPurpose, PriceUnit } from "./types";

export const DEPOSIT_RATE = 0.3;
export const BALANCE_DUE_DAYS = 7;

export const UNIT_LABEL: Record<PriceUnit, string> = {
  per_person: "per person",
  per_group: "per group",
  per_transfer: "per transfer",
  per_day: "per day",
  per_night: "per night",
  per_hour: "per hour",
};

export type QuoteInput = {
  item: Pick<Item, "price" | "price_unit">;
  guests: number;
  date: string;
  endDate?: string | null;
  addOns: Pick<AddOn, "slug" | "name" | "price" | "price_unit">[];
};

export type Quote = { base: number; addOns: BookingAddOn[]; total: number };

/** The only place a price is worked out. Runs on the server from database values. */
export function quote({ item, guests, date, endDate, addOns }: QuoteInput): Quote | null {
  if (item.price === null) return null;
  const days = endDate ? daysBetween(date, endDate) + 1 : 1;
  const multiplier = item.price_unit === "per_person" ? guests : item.price_unit === "per_day" ? days : 1;
  const baseCents = toCents(item.price) * multiplier;
  const lines = addOns.map((a) => ({
    slug: a.slug,
    name: a.name,
    amount: fromCents(toCents(a.price) * (a.price_unit === "per_person" ? guests : 1)),
  }));
  const totalCents = baseCents + lines.reduce((sum, l) => sum + toCents(l.amount), 0);
  return { base: fromCents(baseCents), addOns: lines, total: fromCents(totalCents) };
}

export type PaymentPlan = {
  deposit: number;
  dueNow: number;
  purpose: PaymentPurpose;
  balance: number;
  balanceDueDate: string | null;
};

/**
 * Activities and fixed-price services: 30% at booking, balance 7 days before.
 * Inside that window the balance would already be due, so the full sum is taken.
 */
export function depositPlan(total: number, date: string, today: string): PaymentPlan {
  const totalCents = toCents(total);
  const depositCents = Math.round(totalCents * DEPOSIT_RATE);
  if (daysBetween(today, date) <= BALANCE_DUE_DAYS || depositCents <= 0) {
    return { deposit: total, dueNow: total, purpose: "full", balance: 0, balanceDueDate: null };
  }
  return {
    deposit: fromCents(depositCents),
    dueNow: fromCents(depositCents),
    purpose: "deposit",
    balance: fromCents(totalCents - depositCents),
    balanceDueDate: addDays(date, -BALANCE_DUE_DAYS),
  };
}
