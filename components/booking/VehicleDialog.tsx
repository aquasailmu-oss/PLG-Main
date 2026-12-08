"use client";

import { useEffect, useRef, useState } from "react";
import { formatPrice } from "@/lib/money";
import { UNIT_LABEL } from "@/lib/pricing";
import type { PriceUnit } from "@/lib/types";

export type VehicleOption = { slug: string; title: string; seats: number | null; price: number | null; price_unit: PriceUnit | null };

export type VehicleChoice = { vehicle: string; hotel: string; from: string; to: string; time: string; notes: string };

type Props = {
  vehicles: VehicleOption[];
  stays: string[];
  guests: number;
  defaultDate: string;
  minDate: string;
  initial: VehicleChoice | null;
  onClose: () => void;
  onChoose: (choice: VehicleChoice) => void;
};

/** The vehicle pop-up (build plan 13.4): which vehicle, which hotel, which dates. */
export function VehicleDialog(props: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState<VehicleChoice>(
    props.initial ?? { vehicle: "", hotel: "", from: props.defaultDate, to: props.defaultDate, time: "", notes: "" },
  );
  const [error, setError] = useState("");

  useEffect(() => {
    // The native dialog traps focus, closes on Esc and restores focus.
    ref.current?.showModal();
  }, []);

  const set = (key: keyof VehicleChoice) => (e: { target: { value: string } }) =>
    setValue((v) => ({ ...v, [key]: e.target.value }));

  function submit() {
    const to = value.to || value.from;
    if (!value.vehicle) return setError("Choose a vehicle.");
    if (value.hotel.trim().length < 2) return setError("Tell us where you are staying.");
    if (!value.from || value.from < props.minDate) return setError("Choose a start date from today onwards.");
    if (to < value.from) return setError("The end date cannot be before the start date.");
    props.onChoose({ ...value, hotel: value.hotel.trim(), to });
  }

  return (
    <dialog ref={ref} className="dialog plate" aria-labelledby="vehicle-title" onClose={props.onClose}>
      <div
        className="grid gap-4 p-2"
        // Enter inside the pop-up must not submit the booking form behind it.
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
            e.preventDefault();
            submit();
          }
        }}
      >
        <h2 id="vehicle-title" className="t-h3">
          Add a private vehicle
        </h2>
        <p className="t-small">A planner confirms availability and the final price, then sends a separate payment link.</p>
        <fieldset className="grid gap-2">
          <legend className="field-label">Vehicle</legend>
          {props.vehicles.map((v) => {
            const tooSmall = v.seats !== null && v.seats < props.guests;
            return (
              <label key={v.slug} className={`check border border-rule p-3 ${tooSmall ? "opacity-60" : ""}`}>
                <input
                  type="radio"
                  name="vehicle-choice"
                  value={v.slug}
                  checked={value.vehicle === v.slug}
                  disabled={tooSmall}
                  onChange={set("vehicle")}
                />
                <span>
                  <strong>{v.title}</strong>
                  <br />
                  <span className="t-small">
                    {v.seats ? `${v.seats} seats` : ""}
                    {v.price !== null ? ` · from ${formatPrice(v.price)}${v.price_unit ? ` ${UNIT_LABEL[v.price_unit]}` : ""}` : ""}
                    {tooSmall ? " · too small for your party" : ""}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>
        <label className="field">
          <span>Your hotel or address</span>
          <input className="input" list="stay-list" value={value.hotel} onChange={set("hotel")} maxLength={200} />
          <datalist id="stay-list">
            {props.stays.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="field">
            <span>From</span>
            <input className="input" type="date" min={props.minDate} value={value.from} onChange={set("from")} />
          </label>
          <label className="field">
            <span>To</span>
            <input className="input" type="date" min={value.from || props.minDate} value={value.to} onChange={set("to")} />
          </label>
        </div>
        <label className="field">
          <span>Pickup time (optional)</span>
          <input className="input" type="time" step={900} value={value.time} onChange={set("time")} />
        </label>
        <label className="field">
          <span>Notes (optional)</span>
          <textarea
            className="input"
            value={value.notes}
            onChange={set("notes")}
            maxLength={500}
            placeholder="Child seats, flight number, luggage"
          />
        </label>
        {error && (
          <p className="notice notice-error" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={submit}>
            Add to my booking
          </button>
          <button type="button" className="btn" onClick={() => ref.current?.close()}>
            Cancel
          </button>
        </div>
      </div>
    </dialog>
  );
}
