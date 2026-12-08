import { describe, expect, it } from "vitest";
import { isAllowedAdmin } from "@/lib/admin/allow-list";
import { itemSchema } from "@/lib/admin/schemas";
import { addDays, todayInMauritius } from "@/lib/dates";
import { hashToken, isTokenShaped, newReference, newToken } from "@/lib/tokens";
import { readSelection } from "@/lib/validation";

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
    ["a vehicle without a hotel", { vehicle: "chauffeur-suv" }],
    ["a vehicle returning before it leaves", { vehicle: "chauffeur-suv", vehicleHotel: "Hotel", vehicleTo: addDays(soon, -1) }],
    ["an end date before the start", { endDate: addDays(soon, -2) }],
  ])("rejects %s", (_, extra) => expect(select(extra).success).toBe(false));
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
