import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutForm } from "@/components/booking/CheckoutForm";
import { PageHero } from "@/components/layout/PageHero";
import { PlannerButton } from "@/components/PlannerButton";
import { priceSelection } from "@/lib/booking/quote";
import { formatDate } from "@/lib/dates";
import { dialCodes } from "@/lib/dial-codes";
import { formatPrice } from "@/lib/money";
import { itemPath } from "@/lib/paths";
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

  const { item, mode, quote, plan, vehicle, bundled } = priced.value;
  const s = selection.data;
  const back = `${itemPath(item)}#reserve`;
  const instant = mode === "instant";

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
          {bundled && <p className="t-label mt-2">Package with {bundled.title}</p>}
          <dl className="mt-3">
            {row(
              "Date",
              s.endDate && s.endDate !== s.date ? `${formatDate(s.date)} to ${formatDate(s.endDate)}` : formatDate(s.date),
            )}
            {row("Guests", s.guests)}
            {quote && row(item.title, formatPrice(quote.base), "base")}
            {quote?.addOns.map((a) => row(a.name, a.amount === null ? "TBC" : formatPrice(a.amount), a.slug))}
            {row(
              instant ? "Total" : "Estimate",
              quote ? <strong>{formatPrice(quote.total)}</strong> : item.type === "activity" ? "Price TBC" : "On request",
              "total",
            )}
            {plan && row(plan.purpose === "deposit" ? "Deposit due now (30%)" : "Due now", <strong>{formatPrice(plan.dueNow)}</strong>, "due")}
            {plan?.balanceDueDate && row(`Balance due by ${formatDate(plan.balanceDueDate)}`, formatPrice(plan.balance), "balance")}
          </dl>
          {vehicle && (
            <div className="mt-4 border border-rule p-3">
              <p className="t-label">Vehicle request</p>
              <p>
                {vehicle.title} · {s.vehicleHotel}
                <br />
                {formatDate(s.vehicleFrom ?? s.date)}
                {s.vehicleTo && s.vehicleTo !== (s.vehicleFrom ?? s.date) ? ` to ${formatDate(s.vehicleTo)}` : ""}
              </p>
              <p className="t-small">
                {vehicle.price !== null ? `From ${formatPrice(vehicle.price)}. ` : ""}Not included in the amounts above: a
                planner confirms the price and sends a separate payment link.
              </p>
            </div>
          )}
          {!instant && <p className="notice mt-4">Nothing is charged now. A planner confirms, then emails a secure payment link.</p>}
          <p className="t-small mt-3">All prices are in euros (EUR).</p>
          <Link href={back} className="link mt-2 inline-block">
            Change my choices
          </Link>
        </section>

        <section aria-labelledby="details-h" className="plate">
          <h2 id="details-h" className="t-h3 mb-3">
            Your details
          </h2>
          <CheckoutForm
            selectionQuery={query.toString()}
            instant={instant}
            defaultHotel={s.vehicleHotel}
            dialCodes={dialCodes()}
          />
        </section>
      </div>
    </>
  );
}
