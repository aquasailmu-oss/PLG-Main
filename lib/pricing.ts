import { addDays, daysBetween } from "./dates";
import { fromCents, toCents } from "./money";
import type { PackageRule, PaymentPurpose, PriceUnit } from "./types";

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

/** What the package takes off the two activities together. 0 while the value is TBC. */
export function packageSavingCents(
  pairCents: number,
  rule: Pick<PackageRule, "discount_type" | "discount_value">,
): number {
  if (!rule.discount_type || rule.discount_value === null) return 0;
  const off = rule.discount_type === "percent" ? Math.round((pairCents * rule.discount_value) / 100) : toCents(rule.discount_value);
  return Math.min(off, pairCents);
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
