import "server-only";
import { getCountries, getCountryCallingCode } from "libphonenumber-js/min";

export type DialCode = { country: string; label: string };

/** Every country's calling code, by country name. Built on the server. */
export function dialCodes(): DialCode[] {
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  return getCountries()
    .map((country) => ({ country, name: names.of(country) ?? country, code: getCountryCallingCode(country) }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
    .map(({ country, name, code }) => ({ country, label: `${name} (+${code})` }));
}
