import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TicketStub } from "@/components/art/TicketStub";
import { PageHero } from "@/components/layout/PageHero";
import { JourneyRows, OrderLines } from "@/components/OrderLines";
import { PlannerButton } from "@/components/PlannerButton";
import { balanceOf } from "@/lib/booking/payment-link";
import { formatDate } from "@/lib/dates";
import { currencyName, formatPrice } from "@/lib/money";
import { findByToken } from "@/lib/payments/service";

export const metadata: Metadata = { title: "Booking confirmation", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Confirmation({ params }: PageProps<"/booking/confirmation/[token]">) {
  const { token } = await params;
  const context = await findByToken(token);
  if (!context) notFound();
  const { payment, booking, item, payments } = context;
  if (!["paid", "refunded", "partially_refunded"].includes(payment.status)) redirect(`/pay/${token}`);

  const { paid, outstanding } = balanceOf(booking, payments);
  const awaiting = booking.confirmation === "pending" && ["deposit_paid", "paid"].includes(booking.status);
  const confirmed = ["deposit_paid", "paid", "completed"].includes(booking.status) && !awaiting;

  const row = (label: string, value: string) => (
    <div className="flex justify-between gap-4 border-b border-rule py-2">
      <dt className="text-muted">{label}</dt>
      <dd className="nums text-right">{value}</dd>
    </div>
  );

  return (
    <>
      <PageHero
        kicker="Booking confirmation"
        title={awaiting ? "Deposit received." : confirmed ? "Your day is booked." : "Booking update"}
        intro={
          awaiting
            ? `Thank you, ${booking.contact.name}. Your request is with a planner, who will confirm your date. We have sent the details to ${booking.contact.email}.`
            : confirmed
              ? `Thank you, ${booking.contact.name}. We have sent the details to ${booking.contact.email}.`
              : undefined
        }
      />
      <div className="mx-auto grid max-w-[640px] gap-6 px-4 pb-16">
        {awaiting && (
          <p className="notice">
            Your date is not confirmed until a planner confirms it. If we cannot take it, your deposit is refunded in full.
          </p>
        )}
        {!confirmed && !awaiting && (
          <p className="notice">
            {booking.status === "refunded"
              ? "This payment has been refunded."
              : booking.confirmation === "declined"
                ? "We could not take this date, and your deposit is being refunded in full. A planner will be in touch."
                : "We received a payment on a booking that is no longer open. A planner will contact you."}
          </p>
        )}
        {confirmed && (
          <div className="plate">
            <TicketStub
              title={item.title}
              line={`${formatDate(booking.date)} · ${booking.guests} ${booking.guests === 1 ? "guest" : "guests"}`}
              reference={booking.reference}
            />
          </div>
        )}
        <dl className="plate">
          {payment.receipt_number && row("Receipt number", payment.receipt_number)}
          {row("Currency", currencyName(payment.currency))}
          {row("Reference", booking.reference)}
          {row("Experience", item.title)}
          {row("Date", formatDate(booking.date))}
          <JourneyRows booking={booking} />
          <OrderLines lines={booking.lines} total={booking.total} />
          {row("Paid", formatPrice(paid))}
          {confirmed && outstanding !== null && row("Balance to pay", formatPrice(outstanding))}
        </dl>
        {confirmed && (
          <p>
            {outstanding
              ? "We will email a secure link for the balance about 7 days before your date."
              : "There is nothing more to pay. A planner will be in touch with the final details."}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          {payment.receipt_number && (
            <Link href={`/booking/receipt/${token}`} className="btn">
              View receipt
            </Link>
          )}
          <PlannerButton message={`Hello, my booking reference is ${booking.reference}.`} className="btn btn-primary" />
          <Link href="/activities" className="btn">
            Browse more
          </Link>
        </div>
      </div>
    </>
  );
}
