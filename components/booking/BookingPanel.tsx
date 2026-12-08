"use client";

import { useEffect, useRef, useState } from "react";
import { formatDate, todayInMauritius } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { depositPlan, quote, UNIT_LABEL } from "@/lib/pricing";
import type { AddOn, ItemType, PackageRule, PriceUnit } from "@/lib/types";
import { VehicleDialog, type VehicleChoice, type VehicleOption } from "./VehicleDialog";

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
  vehicles: VehicleOption[];
  stays: string[];
};

/**
 * Collects the choices and sends them to the cart. Prices shown here are an
 * estimate for the guest; the server works out the real ones.
 */
export function BookingPanel({ item, mode, addOns, blackouts, vehicles, stays, packageOptions = [], packageRule }: Props) {
  const today = todayInMauritius();
  const ranged = item.price_unit === "per_day" || item.type === "vehicle";
  const dateRef = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [guests, setGuests] = useState(Math.min(2, item.max_guests ?? 2));
  const [chosen, setChosen] = useState<string[]>([]);
  const [vehicle, setVehicle] = useState<VehicleChoice | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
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
  const estimate = quote({
    item,
    guests: guests || 1,
    date: date || today,
    endDate: ranged && date && endDate >= date ? endDate : undefined,
    addOns: addOns.filter((a) => chosen.includes(a.slug)),
    bundle: bundle && packageRule ? { item: bundle, rule: packageRule } : null,
  });
  // A package is paid online only if both parts are instant book.
  const effectiveMode = mode === "instant" && (!bundle || bundle.instant) ? "instant" : "request";
  const plan = effectiveMode === "instant" && estimate && date ? depositPlan(estimate.total, date, today) : null;
  const maxGuests = Math.min(item.max_guests ?? 500, bundle?.max_guests ?? 500);
  const rule = packageRule;
  const saving =
    rule?.discount_type && rule.discount_value !== null
      ? rule.discount_type === "percent"
        ? `${rule.discount_value}%`
        : formatPrice(rule.discount_value)
      : null; // TBC: no saving is claimed
  const vehicleTitle = vehicles.find((v) => v.slug === vehicle?.vehicle)?.title;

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

      {vehicles.length > 0 && (
        <div className="border border-rule p-3">
          {vehicle ? (
            <>
              <p>
                <strong>✓ {vehicleTitle}</strong>
                <br />
                <span className="t-small">
                  {vehicle.hotel} · {formatDate(vehicle.from)}
                  {vehicle.to !== vehicle.from ? ` to ${formatDate(vehicle.to)}` : ""}
                </span>
              </p>
              <div className="mt-2 flex gap-3">
                <button type="button" className="btn" onClick={() => setDialogOpen(true)}>
                  Edit vehicle
                </button>
                <button type="button" className="btn" onClick={() => setVehicle(null)}>
                  Remove
                </button>
              </div>
              <input type="hidden" name="vehicle" value={vehicle.vehicle} />
              <input type="hidden" name="vehicleHotel" value={vehicle.hotel} />
              <input type="hidden" name="vehicleFrom" value={vehicle.from} />
              <input type="hidden" name="vehicleTo" value={vehicle.to} />
              <input type="hidden" name="vehicleTime" value={vehicle.time} />
              <input type="hidden" name="vehicleNotes" value={vehicle.notes} />
            </>
          ) : (
            <button type="button" className="btn w-full" onClick={() => setDialogOpen(true)}>
              Add a private vehicle
            </button>
          )}
          {dialogOpen && (
            <VehicleDialog
              vehicles={vehicles}
              stays={stays}
              guests={guests || 1}
              defaultDate={date}
              minDate={today}
              initial={vehicle}
              onClose={() => setDialogOpen(false)}
              onChoose={(choice) => {
                setVehicle(choice);
                setDialogOpen(false);
              }}
            />
          )}
        </div>
      )}

      <div className="border-t border-rule pt-3" aria-live="polite">
        {estimate ? (
          <>
            {estimate.saving > 0 && (
              <p className="nums flex justify-between text-ok">
                <span>Package saving</span>
                <strong>−{formatPrice(estimate.saving)}</strong>
              </p>
            )}
            <p className="nums flex justify-between text-xl">
              <span>
                {effectiveMode === "instant" ? (bundle ? "Package total" : "Total") : bundle ? "Package estimate" : "Estimate"}
              </span>
              <strong>{formatPrice(estimate.total)}</strong>
            </p>
            {plan?.purpose === "deposit" && (
              <p className="t-small nums">
                {formatPrice(plan.dueNow)} deposit today, {formatPrice(plan.balance)} due by {formatDate(plan.balanceDueDate!)}.
              </p>
            )}
            {plan?.purpose === "full" && <p className="t-small">Dates within 7 days are paid in full.</p>}
          </>
        ) : (
          <p>{bundle ? "Package price TBC" : item.type === "activity" ? "Price TBC" : "Price on request"}</p>
        )}
        {vehicle && <p className="t-small">The vehicle is priced and paid separately after a planner confirms.</p>}
        {effectiveMode === "request" && <p className="t-small">Nothing is charged until a planner confirms.</p>}
      </div>
      <button type="submit" className="btn btn-primary" disabled={Boolean(blocked)}>
        {effectiveMode === "instant" ? "Reserve now" : "Request to book"}
      </button>
    </form>
  );
}
