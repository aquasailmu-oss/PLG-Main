"use client";

import { useEffect, useRef, useState } from "react";
import { formatDate, todayInMauritius } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { lineAmount } from "@/lib/booking/lines";
import { buildOrder } from "@/lib/order";
import { depositPlan, UNIT_LABEL } from "@/lib/pricing";
import type { TransportConfig } from "@/lib/transport/config";
import type { AddOn, ItemType, PackageRule, PriceUnit } from "@/lib/types";
import { AirportFields, airportPreview, type AirportValue } from "./AirportFields";
import { fitsParty } from "@/lib/transport/fleet";
import type { TransportChoice } from "@/lib/transport/selection";
import { PlaceFields } from "./PlaceFields";
import { VehicleChoice } from "./VehicleChoice";

export type PackageOption = {
  slug: string;
  title: string;
  price: number | null;
  price_unit: PriceUnit | null;
  max_guests: number | null;
  instant: boolean;
};

type Props = {
  item: {
    slug: string;
    title: string;
    type: ItemType;
    price: number | null;
    price_unit: PriceUnit | null;
    max_guests: number | null;
  };
  /** activities that can be added to make a package, and the rule that discounts it */
  packageOptions?: PackageOption[];
  packageRule?: PackageRule | null;
  mode: "instant" | "request";
  addOns: AddOn[];
  blackouts: string[];
  /** set for activities: private transport and airport transfers can be added */
  transport?: TransportConfig;
  /** null when the airport transfer service is not available */
  airport?: { instant: boolean } | null;
};

/**
 * Collects the choices and sends them to the cart. Prices shown here are an
 * estimate for the guest; the server works out the real ones.
 */
export function BookingPanel({
  item,
  mode,
  addOns,
  blackouts,
  transport: config,
  airport: airportService,
  packageOptions = [],
  packageRule,
}: Props) {
  const today = todayInMauritius();
  const ranged = item.price_unit === "per_day";
  const dateRef = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [guests, setGuests] = useState(Math.min(2, item.max_guests ?? 2));
  const [chosen, setChosen] = useState<string[]>([]);
  const [withTransport, setWithTransport] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [pickup, setPickup] = useState({ place: "", area: "" });
  const [otherDropoff, setOtherDropoff] = useState(false);
  const [dropoff, setDropoff] = useState({ place: "", area: "" });
  const [withAirport, setWithAirport] = useState(false);
  const [airportValue, setAirportValue] = useState<AirportValue>({});
  const [bundleSlug, setBundleSlug] = useState("");

  // "?book=1#reserve" from a card focuses the date picker; "?with=" preselects a package.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("book")) dateRef.current?.focus();
    const wanted = params.get("with");
    // Read once after hydration: the page itself is static and cannot know the address.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (wanted && packageOptions.some((o) => o.slug === wanted)) setBundleSlug(wanted);
  }, [packageOptions]);

  const blocked = date && blackouts.includes(date);
  const bundle = packageOptions.find((o) => o.slug === bundleSlug);
  const airport = withAirport ? airportPreview(airportValue, guests || 1) : null;
  const order = buildOrder({
    item,
    guests: guests || 1,
    date: date || today,
    endDate: ranged && date && endDate >= date ? endDate : undefined,
    addOns: addOns.filter((a) => chosen.includes(a.slug)),
    bundle: bundle && packageRule ? { item: bundle, rule: packageRule } : null,
    config,
    // No transport price is shown until the pickup is set.
    transport:
      withTransport && pickup.place.trim().length >= 2
        ? {
            pickup,
            dropoff: otherDropoff && dropoff.place.trim().length >= 2 ? dropoff : undefined,
            // A vehicle that is too small for the party counts as not chosen yet.
            vehicle: (fitsParty(vehicleId, guests || 1) ? vehicleId : "") as TransportChoice["vehicle"],
          }
        : null,
    airport,
  });
  const journeys = order.lines.filter((l) => l.kind === "transport" || l.kind === "airport");
  const activityPriced = order.lines.every((l) => (l.kind !== "activity" && l.kind !== "package") || l.amount !== null);
  // A deposit is paid now whenever the whole order is priced. If any part is a request, a planner
  // confirms the date afterwards and the deposit is refunded if they cannot.
  const wholeOrderPriced = order.total !== null && order.total > 0;
  const effectiveMode =
    wholeOrderPriced &&
    (item.type === "activity" || (mode === "instant" && (!bundle || bundle.instant) && (!airport || airportService?.instant)))
      ? "instant"
      : "request";
  const confirmFirst =
    effectiveMode === "instant" && !(mode === "instant" && (!bundle || bundle.instant) && (!airport || airportService?.instant));
  const plan = effectiveMode === "instant" && date ? depositPlan(order.total!, date, today) : null;
  const maxGuests = Math.min(item.max_guests ?? 500, bundle?.max_guests ?? 500);
  const rule = packageRule;
  const saving =
    rule?.discount_type && rule.discount_value !== null
      ? rule.discount_type === "percent"
        ? `${rule.discount_value}%`
        : formatPrice(rule.discount_value)
      : null; // TBC: no saving is claimed

  return (
    <form
      action="/cart"
      method="get"
      className="grid gap-4"
      onSubmit={(e) => {
        if (blocked) e.preventDefault();
      }}
    >
      <input type="hidden" name="item" value={item.slug} />
      <div className={ranged ? "grid grid-cols-2 gap-3" : "grid"}>
        <label className="field">
          <span>{ranged ? "From" : "Date"}</span>
          <input
            ref={dateRef}
            className="input"
            type="date"
            name="date"
            min={today}
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={blocked ? true : undefined}
          />
        </label>
        {ranged && (
          <label className="field">
            <span>To (optional)</span>
            <input
              className="input"
              type="date"
              name="endDate"
              min={date || today}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </label>
        )}
      </div>
      {blocked && (
        <p className="notice notice-error" role="alert">
          {formatDate(date)} is not available. Please choose another date.
        </p>
      )}
      <label className="field">
        <span>Guests{maxGuests < 500 ? ` (up to ${maxGuests})` : ""}</span>
        <input
          className="input"
          type="number"
          name="guests"
          min={1}
          max={maxGuests}
          required
          value={guests || ""}
          onChange={(e) => setGuests(Number(e.target.value))}
        />
      </label>

      {packageOptions.length > 0 && (
        <fieldset className="grid gap-2">
          <legend className="field-label">Add a thrill on the water</legend>
          {saving && <p className="t-small">Book them together and save {saving} on the two.</p>}
          <label className="check">
            <input type="radio" name="package" value="" checked={!bundle} onChange={() => setBundleSlug("")} />
            <span>No, the cruise only</span>
          </label>
          {packageOptions.map((o) => (
            <label key={o.slug} className="check">
              <input
                type="radio"
                name="package"
                value={o.slug}
                checked={bundleSlug === o.slug}
                onChange={() => setBundleSlug(o.slug)}
              />
              <span>
                {o.title}{" "}
                <span className="t-small nums">
                  {o.price === null ? "price TBC" : `+ ${formatPrice(o.price)}`}
                  {o.price !== null && o.price_unit ? ` ${UNIT_LABEL[o.price_unit]}` : ""}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {addOns.length > 0 && (
        <fieldset className="grid gap-2">
          <legend className="field-label">Make it yours</legend>
          {addOns.map((a) => (
            <label key={a.slug} className="check">
              <input
                type="checkbox"
                name="addons"
                value={a.slug}
                checked={chosen.includes(a.slug)}
                onChange={(e) =>
                  setChosen((list) => (e.target.checked ? [...list, a.slug] : list.filter((s) => s !== a.slug)))
                }
              />
              <span>
                {a.name}{" "}
                <span className="t-small nums">
                  + {formatPrice(a.price!)}
                  {a.price_unit === "per_person" ? " per person" : ""}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {config && (
        <fieldset className="grid gap-3 border border-rule p-3">
          <legend className="field-label">Getting there</legend>
          <label className="check">
            <input
              type="checkbox"
              name="transport"
              checked={withTransport}
              onChange={(e) => setWithTransport(e.target.checked)}
            />
            <span>Add private transport</span>
          </label>
          {withTransport && (
            <>
              <PlaceFields
                config={config}
                prefix="pickup"
                label="Pickup location"
                {...pickup}
                onChange={(patch) => setPickup((p) => ({ ...p, ...patch }))}
              />
              <VehicleChoice name="transportVehicle" value={vehicleId} guests={guests || 1} onChange={setVehicleId} />
              <label className="check">
                <input
                  type="checkbox"
                  name="otherDropoff"
                  checked={otherDropoff}
                  onChange={(e) => setOtherDropoff(e.target.checked)}
                />
                <span>Drop me off somewhere else</span>
              </label>
              {otherDropoff && (
                <PlaceFields
                  config={config}
                  prefix="dropoff"
                  label="Drop-off location"
                  {...dropoff}
                  onChange={(patch) => setDropoff((p) => ({ ...p, ...patch }))}
                />
              )}
            </>
          )}
          {airportService && (
            <>
              <label className="check">
                <input type="checkbox" checked={withAirport} onChange={(e) => setWithAirport(e.target.checked)} />
                <span>Add an airport transfer</span>
              </label>
              {withAirport && (
                <AirportFields
                  config={config}
                  value={airportValue}
                  defaultGuests={guests || 1}
                  onChange={(patch) => setAirportValue((v) => ({ ...v, ...patch }))}
                />
              )}
            </>
          )}
        </fieldset>
      )}

      <div className="border-t border-rule pt-3" aria-live="polite">
        {journeys.map((line, i) => (
          <p key={i} className="nums flex justify-between gap-3">
            <span className="min-w-0">{line.label}</span>
            <span className="max-w-[55%] text-right">{lineAmount(line)}</span>
          </p>
        ))}
        {order.saving > 0 && (
          <p className="nums flex justify-between text-ok">
            <span>Package saving</span>
            <strong>−{formatPrice(order.saving)}</strong>
          </p>
        )}
        {order.total !== null ? (
          <>
            <p className="nums flex justify-between text-xl">
              <span>
                {effectiveMode === "instant" ? (bundle ? "Package total" : "Total") : bundle ? "Package estimate" : "Estimate"}
              </span>
              <strong>{formatPrice(order.total)}</strong>
            </p>
            {plan?.purpose === "deposit" && (
              <p className="t-small nums">
                {formatPrice(plan.dueNow)} deposit today, {formatPrice(plan.balance)} due by {formatDate(plan.balanceDueDate!)}.
              </p>
            )}
            {plan?.purpose === "full" && <p className="t-small">Dates within 7 days are paid in full.</p>}
          </>
        ) : activityPriced ? (
          <p>Total to be confirmed by a planner</p>
        ) : (
          <p>{bundle ? "Package price TBC" : item.type === "activity" ? "Price TBC" : "Price on request"}</p>
        )}
        {confirmFirst && (
          <p className="t-small">
            A planner confirms your date after the deposit. If we cannot take it, the deposit is refunded in full.
          </p>
        )}
        {effectiveMode === "request" && <p className="t-small">Nothing is charged until a planner confirms.</p>}
      </div>
      <button type="submit" className="btn btn-primary" disabled={Boolean(blocked)}>
        {effectiveMode === "instant" ? (confirmFirst ? "Pay deposit to request" : "Reserve now") : "Request to book"}
      </button>
    </form>
  );
}
