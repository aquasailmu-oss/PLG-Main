"use client";

import { useEffect, useRef, useState } from "react";
import { formatDate, todayInMauritius } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { depositPlan, quote, UNIT_LABEL } from "@/lib/pricing";
import type { AddOn, ItemType, PriceUnit } from "@/lib/types";
import { VehicleDialog, type VehicleChoice, type VehicleOption } from "./VehicleDialog";

type Props = {
  item: {
    slug: string;
    type: ItemType;
    price: number | null;
    price_unit: PriceUnit;
    max_guests: number | null;
  };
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
export function BookingPanel({ item, mode, addOns, blackouts, vehicles, stays }: Props) {
  const today = todayInMauritius();
  const ranged = item.price_unit === "per_day" || item.type === "vehicle";
  const dateRef = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [guests, setGuests] = useState(Math.min(2, item.max_guests ?? 2));
  const [chosen, setChosen] = useState<string[]>([]);
  const [vehicle, setVehicle] = useState<VehicleChoice | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // "?book=1#reserve" from a card focuses the date picker.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("book")) dateRef.current?.focus();
  }, []);

  const blocked = date && blackouts.includes(date);
  const estimate = quote({
    item,
    guests: guests || 1,
    date: date || today,
    endDate: ranged && date && endDate >= date ? endDate : undefined,
    addOns: addOns.filter((a) => chosen.includes(a.slug)),
  });
  const plan = mode === "instant" && estimate && date ? depositPlan(estimate.total, date, today) : null;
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
        <span>Guests{item.max_guests ? ` (up to ${item.max_guests})` : ""}</span>
        <input
          className="input"
          type="number"
          name="guests"
          min={1}
          max={item.max_guests ?? 500}
          required
          value={guests || ""}
          onChange={(e) => setGuests(Number(e.target.value))}
        />
      </label>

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
                  + {formatPrice(a.price)}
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
            <p className="nums flex justify-between text-xl">
              <span>{mode === "instant" ? "Total" : "Estimate"}</span>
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
          <p className="nums">Price on request{item.price !== null ? ` (${UNIT_LABEL[item.price_unit]})` : ""}</p>
        )}
        {vehicle && <p className="t-small">The vehicle is priced and paid separately after a planner confirms.</p>}
        {mode === "request" && <p className="t-small">Nothing is charged until a planner confirms.</p>}
      </div>
      <button type="submit" className="btn btn-primary" disabled={Boolean(blocked)}>
        {mode === "instant" ? "Reserve now" : "Request to book"}
      </button>
    </form>
  );
}
