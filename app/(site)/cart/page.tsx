import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutForm } from "@/components/booking/CheckoutForm";
import { CartAirport } from "@/components/booking/CartAirport";
import { PageHero } from "@/components/layout/PageHero";
import { JourneyRows, OrderLines } from "@/components/OrderLines";
import { PlannerButton } from "@/components/PlannerButton";
import { priceSelection } from "@/lib/booking/quote";
import { formatDate } from "@/lib/dates";
import { dialCodes } from "@/lib/dial-codes";
import { formatPrice } from "@/lib/money";
import { itemPath } from "@/lib/paths";
import { AIRPORT_SLUG } from "@/lib/transport/config";
import { transportConfig } from "@/lib/transport/load";
import { readSelection } from "@/lib/validation";

export const metadata: Metadata = { title: "Your booking", robots: { index: false } };
export const dynamic = "force-dynamic";

function toQuery(params: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : [value]) if (v !== undefined) query.append(key, v);
  }
  return query;
}

function Problem({ message, back }: { message: string; back?: string }) {
  return (
    <>
      <PageHero kicker="Cart" title="Your booking" />
      <div className="mx-auto grid max-w-[640px] gap-4 px-4 pb-16 text-center">
        <p className="notice">{message}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={back ?? "/activities"} className="btn btn-primary">
            {back ? "Change my choices" : "Browse activities"}
          </Link>
          <PlannerButton />
        </div>
      </div>
    </>
  );
}

/** The cart holds one booking: the selection lives in the address, prices come from the server. */
export default async function Cart({ searchParams }: PageProps<"/cart">) {
  const query = toQuery(await searchParams);
  if (!query.get("item")) return <Problem message="Your cart is empty." />;

  const selection = readSelection(query);
  if (!selection.success) return <Problem message={selection.error.issues[0].message} />;
  const priced = await priceSelection(selection.data);
  if (!priced.ok) return <Problem message={priced.message} />;

  const { item, mode, order, plan, confirmFirst } = priced.value;
  const s = selection.data;
  const back = `${itemPath(item)}#reserve`;
  const instant = mode === "instant";
  const own = item.slug === AIRPORT_SLUG;

  const row = (label: string, value: React.ReactNode, key = label) => (
    <div key={key} className="flex justify-between gap-4 border-b border-rule py-2">
      <dt className="text-muted">{label}</dt>
      <dd className="nums text-right">{value}</dd>
    </div>
  );

  return (
    <>
      <PageHero kicker="Cart and checkout" title={instant ? "Your booking" : "Your request"} />
      <div className="wrap grid items-start gap-8 pb-16 lg:grid-cols-2">
        <section aria-labelledby="summary-h" className="plate">
          <h2 id="summary-h" className="t-h3">
            {item.title}
          </h2>
          {item.is_placeholder && <p className="badge mt-2">Sample content</p>}
          <dl className="mt-3">
            {!own &&
              row(
                "Date",
                s.endDate && s.endDate !== s.date ? `${formatDate(s.date)} to ${formatDate(s.endDate)}` : formatDate(s.date),
              )}
            {!own && row("Guests", s.guests)}
            <JourneyRows booking={{ transport: s.transport ?? null, airport: s.airport ?? null }} />
            <OrderLines lines={order.lines} total={order.total} totalLabel={instant ? "Total" : "Estimate"} />
            {plan && row(plan.purpose === "deposit" ? "Deposit due now (30%)" : "Due now", <strong>{formatPrice(plan.dueNow)}</strong>, "due")}
            {plan?.balanceDueDate && row(`Balance due by ${formatDate(plan.balanceDueDate)}`, formatPrice(plan.balance), "balance")}
          </dl>
          {instant && confirmFirst && (
            <p className="notice mt-4">A planner confirms your date after the deposit. If we cannot take it, the deposit is refunded in full.</p>
          )}
          {!instant && <p className="notice mt-4">Nothing is charged now. A planner confirms, then emails a secure payment link.</p>}
          <p className="t-small mt-3">All prices are in euros (EUR).</p>
          <Link href={back} className="link mt-2 inline-block">
            Change my choices
          </Link>
          {!own && (
            <CartAirport
              key={query.toString()}
              query={query.toString()}
              guests={s.guests}
              config={transportConfig()}
            />
          )}
        </section>

        <section aria-labelledby="details-h" className="plate">
          <h2 id="details-h" className="t-h3 mb-3">
            Your details
          </h2>
          <CheckoutForm
            selectionQuery={query.toString()}
            instant={instant}
            defaultHotel={s.transport?.pickup.place ?? (s.airport?.arrival ?? s.airport?.departure)?.place}
            dialCodes={dialCodes()}
          />
        </section>
      </div>
    </>
  );
}
