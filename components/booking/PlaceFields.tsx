"use client";

import { useId } from "react";
import type { TransportConfig } from "@/lib/transport/config";
import { placeOptions } from "@/lib/transport/places";
import { resolveZone } from "@/lib/transport/pricing";

type Props = {
  config: TransportConfig;
  /** field names become `${prefix}Hotel` and `${prefix}Area` */
  prefix: "pickup" | "dropoff" | "arrival" | "departure";
  label: string;
  place: string;
  area: string;
  required?: boolean;
  onChange: (patch: { place?: string; area?: string }) => void;
};

/** Search a hotel or area, or type any address. An unrecognised address can be given an area. */
export function PlaceFields({ config, prefix, label, place, area, required = true, onChange }: Props) {
  const list = useId();
  const unknown = place.trim().length >= 2 && !resolveZone(config, place);
  return (
    <>
      <label className="field">
        <span>{label}</span>
        <input
          className="input"
          name={`${prefix}Hotel`}
          list={list}
          value={place}
          required={required}
          maxLength={200}
          autoComplete="off"
          placeholder="Hotel, area or address"
          onChange={(e) => onChange({ place: e.target.value })}
        />
        <datalist id={list}>
          {placeOptions(config).map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      </label>
      {unknown && (
        <label className="field">
          <span>Which area is it in?</span>
          <select className="input" name={`${prefix}Area`} value={area} onChange={(e) => onChange({ area: e.target.value })}>
            <option value="">Not sure</option>
            {config.zones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}
