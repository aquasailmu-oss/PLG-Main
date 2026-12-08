import { isSupportedCountry, parsePhoneNumberFromString } from "libphonenumber-js/min";

/** "+23052512345" from a country choice and what the guest typed, or null if it cannot be a number there. */
export function internationalNumber(country: string, typed: string): string | null {
  if (!isSupportedCountry(country) || !/^[\d\s()+.-]+$/.test(typed)) return null;
  const parsed = parsePhoneNumberFromString(typed, country);
  // "possible" checks the length only, so that new number ranges are not refused.
  return parsed?.isPossible() ? parsed.number : null;
}
