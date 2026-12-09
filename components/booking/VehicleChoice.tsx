"use client";

import { FLEET, LARGEST_PARTY } from "@/lib/transport/fleet";
import { PlannerButton } from "../PlannerButton";

/** The two vehicles, each with its passenger capacity. Used for transfers and for transport with an activity. */
export function VehicleChoice({
  name,
  value,
  guests,
  onChange,
}: {
  name: "transportVehicle" | "airportVehicle";
  value: string;
  guests: number;
  onChange: (id: string) => void;
}) {
  const none = guests > LARGEST_PARTY;
  return (
    <fieldset className="grid gap-2">
      <legend className="field-label">Vehicle</legend>
      {FLEET.map((v) => {
        const tooSmall = guests > v.maxPassengers;
        return (
          <label key={v.id} className={`check border border-rule p-3 ${tooSmall ? "opacity-60" : ""}`}>
            <input
              type="radio"
              name={name}
              value={v.id}
              checked={value === v.id && !tooSmall}
              disabled={tooSmall}
              required
              onChange={() => onChange(v.id)}
            />
            <span>
              <strong>{v.name}</strong>
              <br />
              <span className="t-small">
                {v.capacity}
                {tooSmall ? " · too small for your party" : ""}
              </span>
            </span>
          </label>
        );
      })}
      {none && (
        <div className="notice grid gap-2">
          <p>No vehicle takes more than {LARGEST_PARTY} passengers. A planner can arrange transport for a larger group.</p>
          <PlannerButton message="Hello, I need transport for a group of more than 15." />
        </div>
      )}
    </fieldset>
  );
}
