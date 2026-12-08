import { journeyRows, lineAmount } from "@/lib/booking/lines";
import { formatPrice } from "@/lib/money";
import type { Booking, OrderLine } from "@/lib/types";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-rule py-2">
      <dt className="min-w-0 text-muted">{label}</dt>
      <dd className="nums max-w-[60%] text-right [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

/** The itemised bill: activity, add-on activity, saving, transport, transfers, total. */
export function OrderLines({
  lines,
  total,
  totalLabel = "Total",
}: {
  lines: OrderLine[];
  total: number | null;
  totalLabel?: string;
}) {
  return (
    <>
      {lines.map((line, i) => (
        <Row key={i} label={line.label}>
          {lineAmount(line)}
        </Row>
      ))}
      <Row label={totalLabel}>
        <strong>{total === null ? "To be confirmed by a planner" : formatPrice(total)}</strong>
      </Row>
    </>
  );
}

export function JourneyRows({ booking }: { booking: Pick<Booking, "transport" | "airport"> }) {
  return (
    <>
      {journeyRows(booking).map(([label, value]) => (
        <Row key={label} label={label}>
          {value}
        </Row>
      ))}
    </>
  );
}
