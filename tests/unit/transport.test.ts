import { describe, expect, it } from "vitest";
import data from "@/data/transport.json";
import { buildOrder } from "@/lib/order";
import { transportSchema, type TransportConfig } from "@/lib/transport/config";
import { airportPrice, resolveZone, rupees, transportPrice } from "@/lib/transport/pricing";

const ACTIVITIES = [
  "private-catamaran-5-island-tour",
  "private-cataspeed-5-island-tour",
  "private-speedboat-5-island-tour",
  "tube-riding",
  "parasailing",
  "undersea-walk",
  "dolphin-watching",
  "guided-city-tour-port-louis",
  "horse-racing-champ-de-mars",
  "le-pouce-mountain-hiking",
  "pieter-both-hiking",
];

const config: TransportConfig = {
  currency: "MUR",
  exchangeRates: { EUR: 50, GBP: 60, USD: 45 },
  guestsPerVehicle: 4,
  zones: [
    { id: "north", name: "North coast", areas: ["Grand Baie"] },
    { id: "east", name: "East coast", areas: ["Belle Mare"] },
  ],
  hotels: { "Sample Hotel": "east" },
  activities: {
    car: { basis: "per_vehicle", prices: { north: 2000, east: null } },
    seat: { basis: "per_person", prices: { north: 300 } },
    nobasis: { basis: null, prices: { north: 300 } },
  },
  airport: { basis: "per_vehicle", fromAirport: { north: 1500 }, toAirport: { north: 1600 } },
};

const price = (input: Partial<Parameters<typeof transportPrice>[1]> = {}) =>
  transportPrice(config, { activity: "car", pickupZone: "north", guests: 2, ...input });
const confirm = { status: "confirm", mur: null };

describe("the price file", () => {
  it("is valid and has a row for every activity and zone", () => {
    const file = transportSchema.parse(data);
    const zones = file.zones.map((z) => z.id).sort();
    expect(Object.keys(file.activities).sort()).toEqual([...ACTIVITIES].sort());
    for (const activity of Object.values(file.activities)) expect(Object.keys(activity.prices).sort()).toEqual(zones);
    expect(Object.keys(file.airport.fromAirport).sort()).toEqual(zones);
    expect(Object.keys(file.airport.toAirport).sort()).toEqual(zones);
  });

  it("is rejected if a zone is mistyped", () => {
    expect(transportSchema.safeParse({ ...config, hotels: { H: "esat" } }).success).toBe(false);
  });
});

describe("transport price", () => {
  it("charges per vehicle, adding vehicles for a larger party", () => {
    expect(price()).toEqual({ status: "priced", mur: 2000, eur: 40 });
    expect(price({ guests: 5 })).toEqual({ status: "priced", mur: 4000, eur: 80 });
  });

  it("charges per person", () => {
    expect(price({ activity: "seat", guests: 3 })).toEqual({ status: "priced", mur: 900, eur: 18 });
  });

  it("accepts a drop-off in the same zone and no other", () => {
    expect(price({ dropoffZone: "north" }).status).toBe("priced");
    expect(price({ dropoffZone: "east" })).toEqual(confirm);
    expect(price({ dropoffZone: null })).toEqual(confirm);
  });

  it.each([
    ["no pickup zone", { pickupZone: null }],
    ["no price for the zone", { pickupZone: "east" }],
    ["an activity not in the file", { activity: "new-one" }],
    ["per vehicle or per person not said", { activity: "nobasis" }],
  ])("needs confirmation with %s", (_, input) => expect(price(input)).toEqual(confirm));

  it("needs confirmation when the vehicle size is unknown", () => {
    expect(transportPrice({ ...config, guestsPerVehicle: null }, { activity: "car", pickupZone: "north", guests: 2 })).toEqual(confirm);
  });

  it("knows the rupees but cannot charge without the euro rate", () => {
    const noRate = { ...config, exchangeRates: { EUR: null, GBP: null, USD: null } };
    expect(transportPrice(noRate, { activity: "car", pickupZone: "north", guests: 2 })).toEqual({ status: "confirm", mur: 2000 });
    expect(rupees(noRate, 2000)).toBe("Rs 2,000");
    expect(rupees(config, 1800)).toBe("Rs 1,800 (about £30.00, US$40.00)");
  });

  it("prices each airport direction separately", () => {
    expect(airportPrice(config, { direction: "from_airport", zone: "north", guests: 2 })).toMatchObject({ mur: 1500 });
    expect(airportPrice(config, { direction: "to_airport", zone: "north", guests: 2 })).toMatchObject({ mur: 1600 });
    expect(airportPrice(config, { direction: "to_airport", zone: "east", guests: 2 })).toEqual(confirm);
  });

  it("finds the zone from a hotel, an area, or the guest's choice", () => {
    expect(resolveZone(config, " sample hotel ", "north")).toBe("east"); // a listed hotel wins
    expect(resolveZone(config, "Belle Mare")).toBe("east");
    expect(resolveZone(config, "12 Some Street", "north")).toBe("north");
    expect(resolveZone(config, "12 Some Street")).toBeNull();
    expect(resolveZone(config, "12 Some Street", "moon")).toBeNull();
  });
});

describe("one order", () => {
  const activity = { slug: "car", title: "Trip", price: 100, price_unit: "per_group" as const };

  it("adds transport and transfers to the total as their own lines", () => {
    const order = buildOrder({
      item: activity,
      guests: 2,
      date: "2027-01-10",
      config,
      transport: { pickup: { place: "Grand Baie" } },
      airport: { direction: "arrival", guests: 2, luggage: 2, arrival: { place: "Grand Baie", flight: "XX1", at: "2027-01-09T10:00" } },
    });
    expect(order.lines.map((l) => [l.kind, l.amount])).toEqual([
      ["activity", 100],
      ["transport", 40],
      ["airport", 30],
    ]);
    expect(order.total).toBe(170);
  });

  it("has no total while a journey is unpriced", () => {
    const order = buildOrder({ item: activity, guests: 2, date: "2027-01-10", config, transport: { pickup: { place: "Belle Mare" } } });
    expect(order.total).toBeNull();
    expect(order.lines[1]).toMatchObject({ kind: "transport", amount: null });
  });
});
