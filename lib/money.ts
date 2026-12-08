// All arithmetic is in integer cents; the database stores numeric(10,2).
export const toCents = (amount: number) => Math.round(amount * 100);
export const fromCents = (cents: number) => cents / 100;

/** "12.50" - the format payment APIs expect. */
export const toDecimalString = (amount: number) => (toCents(amount) / 100).toFixed(2);

export function formatPrice(amount: number): string {
  const whole = toCents(amount) % 100 === 0;
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** "EUR (Euro)": receipts always state the currency the money moved in. */
export function currencyName(code: string): string {
  return `${code} (${new Intl.DisplayNames(["en"], { type: "currency" }).of(code) ?? code})`;
}
