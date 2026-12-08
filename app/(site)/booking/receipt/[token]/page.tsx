import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { JourneyRows, OrderLines } from "@/components/OrderLines";
import { PrintButton } from "@/components/PrintButton";
import { formatDate, formatDateTime } from "@/lib/dates";
import { currencyName, formatPrice } from "@/lib/money";
import { findByToken } from "@/lib/payments/service";

export const metadata: Metadata = { title: "Receipt", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The receipt for one payment. Private: reached only through that payment's token. */
export default async function Receipt({ params }: PageProps<"/booking/receipt/[token]">) {
  const { token } = await params;
  const context = await findByToken(token);
  if (!context?.payment.receipt_number) notFound();
  const { payment, booking, item } = context;

  const row = (label: string, value: string) => (
    <div className="flex justify-between gap-4 border-b border-rule py-2">
      <dt className="text-muted">{label}</dt>
      <dd className="nums text-right [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );

  return (
    <div className="mx-auto grid max-w-[640px] gap-6 px-4 section-tight">
      <article className="plate grid gap-4">
        <header className="text-center">
          <Logo />
          <h1 className="t-h2 mt-3">Receipt</h1>
          <p className="t-small">PrimaLuxGo Co ltd, Mauritius</p>
        </header>
        <dl>
          {row("Receipt number", payment.receipt_number!)}
          {row("Date paid", `${formatDateTime(payment.paid_at!)} (Mauritius time)`)}
          {row("Received from", booking.contact.name)}
          {row("Booking reference", booking.reference)}
          {row("Experience", item.title)}
          {row("Date of experience", formatDate(booking.date))}
          {row("Guests", String(booking.guests))}
          {row("Payment for", { deposit: "Deposit", balance: "Balance", full: "Full payment" }[payment.purpose])}
          <JourneyRows booking={booking} />
          <OrderLines lines={booking.lines} total={booking.total} totalLabel="Booking total" />
          {row("Currency", currencyName(payment.currency))}
          {row("Amount received", formatPrice(payment.amount))}
          {payment.refunded_amount > 0 && row("Since refunded", formatPrice(payment.refunded_amount))}
          {row("Paid by", payment.provider === "paypal" ? "PayPal" : "Test payment (no money moved)")}
          {row("Transaction ID", payment.provider_capture_id ?? "—")}
        </dl>
      </article>
      <div className="flex flex-wrap justify-center gap-3 print:hidden">
        <PrintButton />
        <Link href={`/booking/confirmation/${token}`} className="btn">
          Back to my booking
        </Link>
      </div>
    </div>
  );
}
