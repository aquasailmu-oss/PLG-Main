import { describe, expect, it } from "vitest";
import { isAllowedAdmin } from "@/lib/admin/allow-list";
import { itemSchema } from "@/lib/admin/schemas";
import { addDays, todayInMauritius } from "@/lib/dates";
import { hashToken, isTokenShaped, newReference, newToken } from "@/lib/tokens";
import { checkoutSchema, readSelection } from "@/lib/validation";
import { dialCodes } from "@/lib/dial-codes";
import { internationalNumber } from "@/lib/phone";

const soon = addDays(todayInMauritius(), 20);
const select = (extra: Record<string, string>) =>
  readSelection(new URLSearchParams({ item: "pieter-both-hiking", date: soon, guests: "2", ...extra }));

describe("selection", () => {
  it("accepts a normal choice and drops anything like a price", () => {
    const result = select({ price: "1", total: "1" });
    expect(result.success).toBe(true);
    expect(result.data).not.toHaveProperty("price");
    expect(result.data).not.toHaveProperty("total");
  });

  it.each<[string, Record<string, string>]>([
    ["a past date", { date: addDays(todayInMauritius(), -1) }],
    ["an impossible date", { date: "2027-02-30" }],
    ["no guests", { guests: "0" }],
    ["transport without a pickup", { transport: "on", transportVehicle: "toyota-voxy" }],
    ["transport without a vehicle", { transport: "on", pickupHotel: "Hotel" }],
    ["transport in a third vehicle", { transport: "on", pickupHotel: "Hotel", transportVehicle: "suv" }],
    ["a Voxy for six guests", { guests: "6", transport: "on", pickupHotel: "Hotel", transportVehicle: "toyota-voxy" }],
    ["a different drop-off left empty", { transport: "on", pickupHotel: "Hotel", transportVehicle: "toyota-voxy", otherDropoff: "on" }],
    ["a transfer without a flight number", { airport: "arrival", airportVehicle: "toyota-voxy", arrivalAt: `${soon}T10:00`, arrivalHotel: "Hotel", luggage: "2" }],
    ["a transfer without a vehicle", { airport: "arrival", arrivalFlight: "XX123", arrivalAt: `${soon}T10:00`, arrivalHotel: "Hotel", luggage: "2" }],
    ["a transfer without luggage", { airport: "arrival", airportVehicle: "toyota-voxy", arrivalFlight: "XX123", arrivalAt: `${soon}T10:00`, arrivalHotel: "Hotel" }],
    ["an end date before the start", { endDate: addDays(soon, -2) }],
  ])("rejects %s", (_, extra) => expect(select(extra).success).toBe(false));
});

describe("booking details", () => {
  const form = {
    name: "Test Guest",
    email: "A@Example.com",
    phoneCountry: "MU",
    phoneNumber: "5251 2345",
    idNumber: " p1234567 ",
    age: "34",
    gender: "undisclosed",
    accept: "on",
  };

  it("stores an international number and a tidy ID", () => {
    expect(checkoutSchema.parse(form)).toMatchObject({ phone: "+23052512345", idNumber: "P1234567", email: "a@example.com", age: 34 });
  });

  it("reads numbers by their country", () => {
    expect(internationalNumber("GB", "07911 123456")).toBe("+447911123456");
    expect(internationalNumber("FR", "06 12 34 56 78")).toBe("+33612345678");
    expect(internationalNumber("MU", "12")).toBeNull();
    expect(internationalNumber("MU", "call me")).toBeNull();
    expect(internationalNumber("XX", "52512345")).toBeNull();
  });

  it.each(["name", "phoneCountry", "phoneNumber", "idNumber", "age", "gender"])("requires %s", (field) => {
    expect(checkoutSchema.safeParse({ ...form, [field]: "" }).success).toBe(false);
  });

  it.each([{ age: "0" }, { age: "130" }, { age: "ten" }, { idNumber: "<script>" }, { gender: "x" }])("rejects %o", (bad) => {
    expect(checkoutSchema.safeParse({ ...form, ...bad }).success).toBe(false);
  });

  it("offers a code for every country, including Mauritius", () => {
    expect(dialCodes().length).toBeGreaterThan(200);
    expect(dialCodes()).toContainEqual({ country: "MU", label: "Mauritius (+230)" });
  });
});

describe("airport transfer on its own", () => {
  const read = (extra: Record<string, string>) =>
    readSelection(new URLSearchParams({ item: "airport-transfers", airportGuests: "3", luggage: "4", airportVehicle: "toyota-voxy", ...extra }));
  const later = addDays(soon, 7);

  it("takes its date and party from the transfer, and reuses the arrival hotel", () => {
    const result = read({
      airport: "return",
      arrivalFlight: "xx 123",
      arrivalAt: `${soon}T06:10`,
      arrivalHotel: "Grand Baie",
      departureFlight: "XX124",
      departureAt: `${later}T21:00`,
    });
    expect(result.data).toMatchObject({
      date: soon,
      guests: 3,
      airport: { vehicle: "toyota-voxy", luggage: 4, arrival: { flight: "XX 123" }, departure: { place: "Grand Baie" } },
    });
  });

  it("holds a party to the vehicle's capacity", () => {
    const fields = { airport: "arrival", arrivalFlight: "XX1", arrivalAt: `${soon}T06:00`, arrivalHotel: "Hotel" };
    expect(read({ ...fields, airportGuests: "6" }).success).toBe(false); // too many for a Voxy
    expect(read({ ...fields, airportGuests: "6", airportVehicle: "toyota-hiace" }).success).toBe(true);
    expect(read({ ...fields, airportGuests: "16", airportVehicle: "toyota-hiace" }).success).toBe(false);
  });

  it("needs a direction, and a departure after the arrival", () => {
    expect(read({}).success).toBe(false);
    expect(
      read({
        airport: "return",
        arrivalFlight: "XX1",
        arrivalAt: `${later}T06:00`,
        arrivalHotel: "Hotel",
        departureFlight: "XX2",
        departureAt: `${soon}T06:00`,
      }).success,
    ).toBe(false);
  });
});

describe("admin rules", () => {
  it("allows only listed addresses", () => {
    expect(isAllowedAdmin("Owner@Example.com", "owner@example.com, two@example.com")).toBe(true);
    expect(isAllowedAdmin("other@example.com", "owner@example.com")).toBe(false);
    expect(isAllowedAdmin("owner@example.com", "")).toBe(false);
    expect(isAllowedAdmin(undefined, "owner@example.com")).toBe(false);
  });

  const form = {
    type: "stay",
    title: "T",
    slug: "t",
    category_id: "1b4e28ba-2fa1-4d2b-883f-0016d3cca427",
    summary: "",
    description: "",
    price: "",
    price_unit: "per_night",
    subcategory_id: "",
    status: "live",
    request_only: "",
    duration: "",
    max_guests: "",
    youtube_url: "",
    inclusions: "a\n\n b ",
    exclusions: "",
    location_name: "",
    area: "",
    sort_order: "1",
  };

  it("forces stays to be enquiries and cleans lists", () => {
    const parsed = itemSchema.parse(form);
    expect(parsed).toMatchObject({ enquiry_only: true, price: null, inclusions: ["a", "b"], is_published: false });
  });

  it("refuses a link that is not YouTube", () => {
    expect(itemSchema.safeParse({ ...form, youtube_url: "https://example.com/v" }).success).toBe(false);
  });
});

describe("tokens", () => {
  it("are long, URL safe and stored only as a hash", () => {
    const { token, hash } = newToken();
    expect(isTokenShaped(token)).toBe(true);
    expect(hash).toBe(hashToken(token));
    expect(hash).not.toContain(token);
    expect(newToken().token).not.toBe(token);
    expect(newReference()).toMatch(/^PLG-[A-Z2-9]{8}$/);
  });
});
