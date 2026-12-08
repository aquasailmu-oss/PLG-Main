"use client";

import { useState } from "react";
import { lineAmount } from "@/lib/booking/lines";
import { todayInMauritius } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { buildOrder } from "@/lib/order";
import type { TransportConfig } from "@/lib/transport/config";
import { AirportFields, airportPreview, type AirportValue } from "./AirportFields";

/** A transfer booked on its own. */
export function AirportPanel({ slug, config, instant }: { slug: string; config: TransportConfig; instant: boolean }) {
  const [value, setValue] = useState<AirportValue>({});
  const airport = airportPreview(value, 2);
  const order = buildOrder({ item: null, guests: airport?.guests ?? 2, date: todayInMauritius(), config, airport });
  const pay = instant && order.total !== null;

  return (
    <form action="/cart" method="get" className="grid gap-4">
      <input type="hidden" name="item" value={slug} />
      <AirportFields
        config={config}
        value={value}
        defaultGuests={2}
        required
        onChange={(patch) => setValue((v) => ({ ...v, ...patch }))}
      />
      <div className="border-t border-rule pt-3" aria-live="polite">
        {order.lines.map((line, i) => (
          <p key={i} className="nums flex justify-between gap-3">
            <span>{line.label}</span>
            <span className="text-right">{lineAmount(line)}</span>
          </p>
        ))}
        {order.total !== null && (
          <p className="nums flex justify-between text-xl">
            <span>Total</span>
            <strong>{formatPrice(order.total)}</strong>
          </p>
        )}
        {!pay && <p className="t-small">Nothing is charged until a planner confirms.</p>}
      </div>
      <button type="submit" className="btn btn-primary">
        {pay ? "Reserve now" : "Request to book"}
      </button>
    </form>
  );
}
