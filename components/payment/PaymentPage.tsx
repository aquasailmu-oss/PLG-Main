import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHero } from "@/components/layout/PageHero";
import { PlannerButton } from "@/components/PlannerButton";
import { addOnNames } from "@/lib/booking/lines";
import { balanceOf } from "@/lib/booking/payment-link";
import { formatDate, formatDateTime, todayInMauritius } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { livePayments, paymentProvider } from "@/lib/payments";
import { findByToken, type PaymentContext } from "@/lib/payments/service";
import { itemPath } from "@/lib/paths";
import { depositPlan } from "@/lib/pricing";
import { PaymentPanel, PaymentStatus } from "./PaymentPanel";

/** restart: nothing has been paid, so the guest may begin a fresh booking. */
type Closed = { title: string; text: string; restart?: boolean } | null;

function closedReason({ payment, booking, item, bundled }: PaymentContext): Closed {
  if (payment.status === "void") return { title: "Link replaced", text: "This link has been replaced. Please use the latest email from us." };
  if (booking.status === "cancelled") return { title: "Booking closed", text: "This booking has been cancelled. You have not been charged by this link." };
  if (["created", "failed"].includes(payment.status)) {
    if (Date.parse(payment.expires_at) < Date.now() || (booking.status === "awaiting_payment" && booking.date < todayInMauritius())) {
      // A balance link belongs to a booking that exists: starting again would make a second one.
      return booking.status === "awaiting_payment"
        ? {
            title: "Link expired",
            text: "This payment link has expired and nothing was charged. You can start again, or speak to a planner.",
            restart: true,
          }
        : {
            title: "Link expired",
            text: "This payment link has expired and nothing was charged by it. Your booking stays as it is; please ask a planner for a new link.",
          };
    }
    if (livePayments() && (item.is_placeholder || bundled?.is_placeholder)) {
      return { title: "Not yet open", text: "Online payment is not open for this item yet. Please speak to a planner." };
    }
  }
  return null;
}

/** Shared by /checkout/[token] (instant bookings) and /pay/[token] (emailed links). */
export async function PaymentPage({ token }: { token: string }) {
  const context = await findByToken(token);
  if (!context) notFound();
  const { payment, booking, item, bundled, payments } = context;
  const extras = addOnNames(booking, bundled?.title);
  if (["paid", "refunded", "partially_refunded"].includes(payment.status)) redirect(`/booking/confirmation/${token}`);

  const closed = closedReason(context);
  const confirming = ["capturing", "pending", "review"].includes(payment.status);
  const { paid } = balanceOf(booking, payments);
  const plan = payment.purpose === "deposit" ? depositPlan(booking.total ?? 0, booking.date, todayInMauritius()) : null;

  const row = (label: string, value: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-b border-rule py-2">
      <dt className="text-muted">{label}</dt>
      <dd className="nums text-right">{value}</dd>
    </div>
  );

  return (
    <>
      <PageHero kicker="Secure checkout" title={closed ? closed.title : payment.purpose === "balance" ? "Your balance" : "Payment"} />
      <div className="wrap grid items-start gap-8 pb-16 lg:grid-cols-2">
        <section aria-labelledby="summary-h" className="plate">
          <h2 id="summary-h" className="t-h3">
            {item.title}
          </h2>
          <dl className="mt-3">
            {row("Reference", booking.reference)}
            {row("Name", booking.contact.name)}
            {row("Date", formatDate(booking.date))}
            {row("Guests", booking.guests)}
            {bundled && row("Package with", bundled.title)}
            {extras.length > 0 && row("Add-ons", extras.join(", "))}
            {booking.total !== null && row("Total", formatPrice(booking.total))}
            {paid > 0 && row("Already paid", formatPrice(paid))}
            {row(
              { deposit: "Deposit due now", balance: "Balance due now", full: "Due now" }[payment.purpose],
              <strong>{formatPrice(payment.amount)}</strong>,
            )}
            {plan?.balanceDueDate && booking.total !== null && row(
              `Balance due by ${formatDate(plan.balanceDueDate)}`,
              formatPrice(booking.total - payment.amount),
            )}
          </dl>
          <p className="t-small mt-3">All amounts are in euros (EUR).</p>
        </section>

        <section aria-labelledby="pay-h" className="plate grid gap-4">
          <h2 id="pay-h" className="t-h3">
            {closed ? "What next" : "Pay securely"}
          </h2>
          {closed ? (
            <>
              <p className="notice">{closed.text}</p>
              {closed.restart && (
                <Link href={`${itemPath(item)}#reserve`} className="btn">
                  Start again
                </Link>
              )}
            </>
          ) : confirming ? (
            <PaymentStatus token={token} />
          ) : (
            <>
              {booking.status === "awaiting_payment" && (
                <p className="t-small">This link is open until {formatDateTime(payment.expires_at)} (Mauritius time).</p>
              )}
              <PaymentPanel token={token} amountLabel={formatPrice(payment.amount)} config={paymentProvider().clientConfig()} />
              <p className="t-small">Payments are processed securely. We never see or store your card details.</p>
            </>
          )}
          <PlannerButton message={`Hello, I have a question about booking ${booking.reference}.`} />
        </section>
      </div>
    </>
  );
}
