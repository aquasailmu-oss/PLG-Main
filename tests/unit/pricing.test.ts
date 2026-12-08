import { describe, expect, it } from "vitest";
import { bookingMode } from "@/lib/booking-mode";
import { todayInMauritius } from "@/lib/dates";
import { toDecimalString } from "@/lib/money";
import { depositPlan, quote } from "@/lib/pricing";
import { tbcFields } from "@/lib/tbc";

const addOn = (price: number, price_unit: "per_booking" | "per_person") => ({ slug: "x", name: "X", price, price_unit });

describe("quote", () => {
  it("multiplies per-person prices and add-ons", () => {
    const q = quote({
      item: { price: 90, price_unit: "per_person" },
      guests: 3,
      date: "2027-01-10",
      addOns: [addOn(150, "per_booking"), addOn(10, "per_person")],
    });
    expect(q).toMatchObject({ base: 270, total: 450 });
  });

  it("charges a group price once", () => {
    expect(quote({ item: { price: 1140, price_unit: "per_group" }, guests: 6, date: "2027-01-10", addOns: [] })?.total).toBe(1140);
  });

  it("counts both ends of a day range", () => {
    const q = quote({ item: { price: 150, price_unit: "per_day" }, guests: 2, date: "2027-01-10", endDate: "2027-01-12", addOns: [] });
    expect(q?.total).toBe(450);
  });

  it("has no floating point drift", () => {
    expect(quote({ item: { price: 19.99, price_unit: "per_person" }, guests: 3, date: "2027-01-10", addOns: [] })?.total).toBe(59.97);
  });

  it("returns nothing for price on request", () => {
    expect(quote({ item: { price: null, price_unit: "per_group" }, guests: 1, date: "2027-01-10", addOns: [] })).toBeNull();
  });
});

describe("package", () => {
  const cruise = { price: 600, price_unit: "per_group" as const };
  const thrill = { slug: "t", title: "Thrill", price: 50, price_unit: "per_person" as const };
  const pair = (rule: { discount_type: "percent" | "fixed" | null; discount_value: number | null }, item = thrill) =>
    quote({ item: cruise, guests: 2, date: "2027-01-10", addOns: [], bundle: { item, rule } });

  it("claims no saving while the discount is TBC", () => {
    const q = pair({ discount_type: null, discount_value: null });
    expect(q).toMatchObject({ total: 700, saving: 0 });
    expect(q?.addOns.map((a) => a.slug)).toEqual(["t"]);
  });

  it("takes a percentage off the two together", () => {
    const q = pair({ discount_type: "percent", discount_value: 10 });
    expect(q).toMatchObject({ total: 630, saving: 70 });
    expect(q?.addOns).toContainEqual({ slug: "package-saving", name: "Package saving", amount: -70 });
  });

  it("takes a fixed amount off once, never more than the pair costs", () => {
    expect(pair({ discount_type: "fixed", discount_value: 25 })).toMatchObject({ total: 675, saving: 25 });
    expect(pair({ discount_type: "fixed", discount_value: 9999 })).toMatchObject({ total: 0, saving: 700 });
  });

  it("gives no total while either price is TBC", () => {
    expect(pair({ discount_type: "percent", discount_value: 10 }, { ...thrill, price: null as unknown as number })).toBeNull();
  });
});

describe("TBC", () => {
  it("lists what an experience is missing", () => {
    expect(
      tbcFields({
        type: "activity",
        price: null,
        price_unit: null,
        duration: null,
        max_guests: null,
        inclusions: [],
        exclusions: [],
        request_only: null,
        area: "east",
      }),
    ).toEqual([
      "price",
      "per person or per group",
      "duration",
      "maximum guests",
      "included",
      "not included",
      "booking mode",
    ]);
  });
});

describe("depositPlan", () => {
  it("takes 30% now and the rest 7 days before", () => {
    expect(depositPlan(330, "2027-01-30", "2027-01-01")).toEqual({
      deposit: 99,
      dueNow: 99,
      purpose: "deposit",
      balance: 231,
      balanceDueDate: "2027-01-23",
    });
  });

  it("rounds to cents and never loses one", () => {
    const plan = depositPlan(33.35, "2027-03-01", "2027-01-01");
    expect(plan.dueNow).toBe(10.01);
    expect(plan.dueNow + plan.balance).toBeCloseTo(33.35, 10);
  });

  it.each([["2027-01-08"], ["2027-01-01"]])("takes everything for %s (7 days or less)", (date) => {
    expect(depositPlan(100, date, "2027-01-01")).toMatchObject({ purpose: "full", dueNow: 100, balance: 0 });
  });

  it("takes a deposit 8 days out", () => {
    expect(depositPlan(100, "2027-01-09", "2027-01-01").purpose).toBe("deposit");
  });
});

describe("helpers", () => {
  it("formats amounts for payment APIs", () => {
    expect(toDecimalString(99)).toBe("99.00");
    expect(toDecimalString(0.1 + 0.2)).toBe("0.30");
  });

  it("uses the Mauritius calendar day (UTC+4)", () => {
    expect(todayInMauritius(new Date("2027-01-01T21:00:00Z"))).toBe("2027-01-02");
    expect(todayInMauritius(new Date("2027-01-01T19:00:00Z"))).toBe("2027-01-01");
  });

  it("chooses how each item is booked", () => {
    const base = {
      type: "activity" as const,
      price: 10,
      price_unit: "per_person" as const,
      request_only: false,
      enquiry_only: false,
      is_placeholder: false,
    };
    // TBC values always mean "request to book"
    expect(bookingMode({ ...base, request_only: null })).toBe("request");
    expect(bookingMode({ ...base, price_unit: null })).toBe("request");
    expect(bookingMode(base)).toBe("instant");
    expect(bookingMode({ ...base, request_only: true })).toBe("request");
    expect(bookingMode({ ...base, price: null })).toBe("request");
    expect(bookingMode({ ...base, type: "vehicle" })).toBe("request");
    expect(bookingMode({ ...base, type: "stay" })).toBe("enquiry");
    expect(bookingMode({ ...base, is_placeholder: true })).toBe("instant");
    // sample content is never sold for real money
    expect(bookingMode({ ...base, is_placeholder: true }, true)).toBe("enquiry");
  });
});
