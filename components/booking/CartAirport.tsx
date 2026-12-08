"use client";

import Link from "next/link";
import { useState } from "react";
import type { TransportConfig } from "@/lib/transport/config";
import { readTransportFields, TRANSPORT_FIELD_NAMES } from "@/lib/transport/selection";
import { AirportFields, type AirportValue } from "./AirportFields";

const AIRPORT_NAMES = TRANSPORT_FIELD_NAMES.slice(TRANSPORT_FIELD_NAMES.indexOf("airport"));

/** The airport-transfer suggestion in the cart. It rebuilds the cart address; the server prices it. */
export function CartAirport({ query, guests, config }: { query: string; guests: number; config: TransportConfig }) {
  const params = new URLSearchParams(query);
  const added = Boolean(params.get("airport"));
  const [value, setValue] = useState<AirportValue>(() => readTransportFields(params));
  const kept = [...params].filter(([key]) => !AIRPORT_NAMES.includes(key));

  return (
    <details className="mt-4 border border-rule p-3">
      <summary className="t-label">{added ? "Change airport transfer" : "Add an airport transfer"}</summary>
      <form action="/cart" method="get" className="mt-3 grid gap-3">
        {kept.map(([key, v], i) => (
          <input key={`${key}-${i}`} type="hidden" name={key} value={v} />
        ))}
        <AirportFields
          config={config}
          value={value}
          defaultGuests={guests}
          onChange={(patch) => setValue((v) => ({ ...v, ...patch }))}
        />
        <button type="submit" className="btn">
          Update my order
        </button>
        {added && (
          <Link href={`/cart?${new URLSearchParams(kept)}`} className="link">
            Remove airport transfer
          </Link>
        )}
      </form>
    </details>
  );
}
