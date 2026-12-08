import { addDays, daysBetween } from "./dates";
import { fromCents, toCents } from "./money";
import type { AddOn, BookingAddOn, Item, PackageRule, PaymentPurpose, PriceUnit } from "./types";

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

type Priced = Pick<Item, "price" | "price_unit">;

export type QuoteInput = {
  item: Priced;
  guests: number;
  date: string;
  endDate?: string | null;
  addOns: Pick<AddOn, "slug" | "name" | "price" | "price_unit">[];
  /** The second activity of a package, with the rule that discounts the pair. */
  bundle?: { item: Priced & Pick<Item, "slug" | "title">; rule: Pick<PackageRule, "discount_type" | "discount_value"> } | null;
};

export type Quote = { base: number; addOns: BookingAddOn[]; total: number; saving: number };

function itemCents(item: Priced, guests: number, days: number): number | null {
  if (item.price === null || item.price_unit === null) return null; // TBC
  const multiplier = item.price_unit === "per_person" ? guests : item.price_unit === "per_day" ? days : 1;
  return toCents(item.price) * multiplier;
}

/** What the package takes off the two activities together. 0 while the value is TBC. */
export function packageSavingCents(
  pairCents: number,
  rule: Pick<PackageRule, "discount_type" | "discount_value">,
): number {
  if (!rule.discount_type || rule.discount_value === null) return 0;
  const off = rule.discount_type === "percent" ? Math.round((pairCents * rule.discount_value) / 100) : toCents(rule.discount_value);
  return Math.min(off, pairCents);
}

/** The only place a price is worked out. Runs on the server from database values. */
export function quote({ item, guests, date, endDate, addOns, bundle }: QuoteInput): Quote | null {
  const days = endDate ? daysBetween(date, endDate) + 1 : 1;
  const baseCents = itemCents(item, guests, days);
  if (baseCents === null) return null;

  const lines: BookingAddOn[] = [];
  let totalCents = baseCents;
  let savingCents = 0;
  if (bundle) {
    const second = itemCents(bundle.item, guests, days);
    if (second === null) return null;
    savingCents = packageSavingCents(baseCents + second, bundle.rule);
    lines.push({ slug: bundle.item.slug, name: bundle.item.title, amount: fromCents(second) });
    totalCents += second - savingCents;
  }
  for (const a of addOns) {
    if (a.price === null || a.price_unit === null) continue; // TBC add-ons cannot be selected
    const cents = toCents(a.price) * (a.price_unit === "per_person" ? guests : 1);
    lines.push({ slug: a.slug, name: a.name, amount: fromCents(cents) });
    totalCents += cents;
  }
  if (savingCents > 0) lines.push({ slug: "package-saving", name: "Package saving", amount: -fromCents(savingCents) });

  return { base: fromCents(baseCents), addOns: lines, total: fromCents(totalCents), saving: fromCents(savingCents) };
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
