import { describe, expect, it } from "vitest";
import data from "@/data/transport.json";
import { buildOrder } from "@/lib/order";
import { transportSchema, type TransportConfig } from "@/lib/transport/config";
import { FLEET, fitsParty, vehicleById } from "@/lib/transport/fleet";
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
  "minissy-waterfall",
  "alexander-waterfall",
  "le-morne-brabant-mountain-climbing",
];

const VOXY = "toyota-voxy" as const;
const HIACE = "toyota-hiace" as const;

const empty = { [VOXY]: {}, [HIACE]: {} };
const config: TransportConfig = {
  currency: "MUR",
  exchangeRates: { EUR: 50, GBP: 60, USD: 45 },
  zones: [
    { id: "north", name: "North coast", areas: ["Grand Baie"] },
    { id: "east", name: "East coast", areas: ["Belle Mare"] },
  ],
  hotels: { "Sample Hotel": "east" },
  activities: {
    car: { [VOXY]: { north: 2000, east: null }, [HIACE]: { north: 3500 } },
    unpriced: empty,
  },
  airport: {
    fromAirport: { [VOXY]: { north: 1500 }, [HIACE]: { north: 2500 } },
    toAirport: { [VOXY]: { north: 1600 }, [HIACE]: {} },
  },
};

const price = (input: Partial<Parameters<typeof transportPrice>[1]> = {}) =>
  transportPrice(config, { activity: "car", vehicle: VOXY, pickupZone: "north", guests: 2, ...input });
const confirm = { status: "confirm", mur: null };

describe("the fleet", () => {
  it("is exactly the Voxy and the Hiace, with their capacities", () => {
    expect(FLEET.map((v) => [v.name, v.capacity])).toEqual([
      ["Toyota Voxy", "4 to 5 passengers"],
      ["Toyota Hiace 15-seater van", "15 passengers"],
    ]);
  });

  it("knows which party fits", () => {
    expect(fitsParty(VOXY, 5)).toBe(true);
    expect(fitsParty(VOXY, 6)).toBe(false);
    expect(fitsParty(HIACE, 15)).toBe(true);
    expect(fitsParty(HIACE, 16)).toBe(false);
    expect(fitsParty("suv", 1)).toBe(false);
    expect(vehicleById("minivan")).toBeNull();
  });
});

describe("the price file", () => {
  it("is valid and has a row for every activity, vehicle and zone", () => {
    const file = transportSchema.parse(data);
    const zones = file.zones.map((z) => z.id).sort();
    expect(Object.keys(file.activities).sort()).toEqual([...ACTIVITIES].sort());
    for (const activity of Object.values(file.activities)) {
      expect(Object.keys(activity).sort()).toEqual([HIACE, VOXY]);
      for (const prices of Object.values(activity)) expect(Object.keys(prices).sort()).toEqual(zones);
    }
    for (const table of [file.airport.fromAirport, file.airport.toAirport]) {
      expect(Object.keys(table).sort()).toEqual([HIACE, VOXY]);
      for (const prices of Object.values(table)) expect(Object.keys(prices).sort()).toEqual(zones);
    }
  });

  it("rejects a third vehicle, and a mistyped zone", () => {
    expect(transportSchema.safeParse({ ...config, activities: { car: { ...empty, suv: {} } } }).success).toBe(false);
    expect(transportSchema.safeParse({ ...config, hotels: { H: "esat" } }).success).toBe(false);
  });
});

describe("transport price", () => {
  it("prices each vehicle separately, per vehicle", () => {
    expect(price()).toEqual({ status: "priced", mur: 2000, eur: 40 });
    expect(price({ vehicle: HIACE })).toEqual({ status: "priced", mur: 3500, eur: 70 });
    expect(price({ guests: 5 })).toEqual({ status: "priced", mur: 2000, eur: 40 }); // not per person
  });

  it("needs confirmation when the vehicle is too small, or not chosen", () => {
    expect(price({ guests: 6 })).toEqual(confirm);
    expect(price({ guests: 6, vehicle: HIACE }).status).toBe("priced");
    expect(price({ guests: 16, vehicle: HIACE })).toEqual(confirm);
    expect(price({ vehicle: null })).toEqual(confirm);
    expect(price({ vehicle: "" })).toEqual(confirm);
  });

  it("accepts a drop-off in the same zone and no other", () => {
    expect(price({ dropoffZone: "north" }).status).toBe("priced");
    expect(price({ dropoffZone: "east" })).toEqual(confirm);
    expect(price({ dropoffZone: null })).toEqual(confirm);
  });

  it.each([
    ["no pickup zone", { pickupZone: null }],
    ["no price for the zone", { pickupZone: "east" }],
    ["no price for that vehicle", { activity: "unpriced" }],
    ["an activity not in the file", { activity: "new-one" }],
  ])("needs confirmation with %s", (_, input) => expect(price(input)).toEqual(confirm));

  it("knows the rupees but cannot charge without the euro rate", () => {
    const noRate = { ...config, exchangeRates: { EUR: null, GBP: null, USD: null } };
    expect(transportPrice(noRate, { activity: "car", vehicle: VOXY, pickupZone: "north", guests: 2 })).toEqual({
      status: "confirm",
      mur: 2000,
    });
    expect(rupees(noRate, 2000)).toBe("Rs 2,000");
    expect(rupees(config, 1800)).toBe("Rs 1,800 (about £30.00, US$40.00)");
  });

  it("prices each airport direction and vehicle separately", () => {
    const from = (vehicle: typeof VOXY | typeof HIACE) => airportPrice(config, { direction: "from_airport", vehicle, zone: "north", guests: 2 });
    expect(from(VOXY)).toMatchObject({ mur: 1500 });
    expect(from(HIACE)).toMatchObject({ mur: 2500 });
    expect(airportPrice(config, { direction: "to_airport", vehicle: VOXY, zone: "north", guests: 2 })).toMatchObject({ mur: 1600 });
    expect(airportPrice(config, { direction: "to_airport", vehicle: HIACE, zone: "north", guests: 2 })).toEqual(confirm);
    expect(airportPrice(config, { direction: "from_airport", vehicle: VOXY, zone: "east", guests: 2 })).toEqual(confirm);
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
  const arrival = { place: "Grand Baie", flight: "XX1", at: "2027-01-09T10:00" };

  it("adds transport and transfers to the total as their own lines, naming the vehicle", () => {
    const order = buildOrder({
      item: activity,
      guests: 2,
      date: "2027-01-10",
      config,
      transport: { pickup: { place: "Grand Baie" }, vehicle: HIACE },
      airport: { direction: "arrival", vehicle: VOXY, guests: 2, luggage: 2, arrival },
    });
    expect(order.lines.map((l) => [l.kind, l.amount])).toEqual([
      ["activity", 100],
      ["transport", 70],
      ["airport", 30],
    ]);
    expect(order.lines[1].label).toBe("Private transport (Toyota Hiace 15-seater van): from Grand Baie, back to Grand Baie");
    expect(order.total).toBe(200);
  });

  it("has no total while a journey is unpriced", () => {
    const order = buildOrder({
      item: activity,
      guests: 2,
      date: "2027-01-10",
      config,
      transport: { pickup: { place: "Belle Mare" }, vehicle: VOXY },
    });
    expect(order.total).toBeNull();
    expect(order.lines[1]).toMatchObject({ kind: "transport", amount: null });
  });
});
