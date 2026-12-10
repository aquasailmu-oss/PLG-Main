import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm } from "@/components/admin/ActionForm";
import { Status, Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db, rows } from "@/lib/admin/queries";
import { BOOKING_STATUSES } from "@/lib/admin/statuses";
import { journeyRows, lineAmount } from "@/lib/booking/lines";
import { balanceOf } from "@/lib/booking/payment-link";
import { formatDate, formatDateTime, todayInMauritius } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { depositPlan } from "@/lib/pricing";
import { genderLabel, type LeadGuest } from "@/lib/guest";
import type { Booking, Payment } from "@/lib/types";
import { changeStatus, decideBooking, saveNotes, sendLink } from "../actions";

type Detail = Booking & {
  item: { title: string; type: string };
  bundled: { title: string } | null;
  payments: Payment[];
};

export default async function BookingDetail({ params }: PageProps<"/admin/bookings/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const booking = await rows<Detail | null>(
    db()
      .from("bookings")
      .select(
        "*, item:items!bookings_item_id_fkey (title, type), bundled:items!bookings_package_item_id_fkey (title), payments (*)",
      )
      .eq("id", id)
      .maybeSingle(),
  );
  if (!booking) notFound();

  const guest = await rows<LeadGuest | null>(db().from("booking_guests").select("*").eq("booking_id", id).maybeSingle());

  const payments = [...booking.payments].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const { paid, outstanding } = balanceOf(booking, payments);
  const closed = booking.status === "cancelled" || booking.status === "refunded";
  const owed = outstanding === null || outstanding > 0;
  const isActivity = booking.item.type === "activity";
  const suggested = booking.total === null ? null : depositPlan(booking.total, booking.date, todayInMauritius());

  const info: [string, React.ReactNode][] = [
    ["Item", booking.item.title],
    ["Package with", booking.bundled?.title ?? "—"],
    ...journeyRows(booking),
    [
      "Date",
      booking.end_date && booking.end_date !== booking.date
        ? `${formatDate(booking.date)} to ${formatDate(booking.end_date)}`
        : formatDate(booking.date),
    ],
    ["Guests", booking.guests],
    ["Guest", booking.contact.name],
    [
      "Email",
      <a key="e" className="link" href={`mailto:${booking.contact.email}`}>
        {booking.contact.email}
      </a>,
    ],
    ["Phone", booking.contact.phone ?? "—"],
    ["NIC / passport", guest?.id_number ?? "—"],
    ["Age", guest?.age ?? "—"],
    ["Gender", guest ? genderLabel(guest.gender) : "—"],
    ["Hotel", booking.hotel ?? "—"],
    ["Pickup time", booking.pickup_time ?? "—"],
    ["Guest notes", booking.notes ?? "—"],
    ...booking.lines.map((line): [string, React.ReactNode] => [line.label, lineAmount(line)]),
    [booking.status === "requested" ? "Estimate" : "Total", booking.total === null ? "To be set" : formatPrice(booking.total)],
    ["Received", formatPrice(paid)],
    ["Outstanding", outstanding === null ? "—" : formatPrice(outstanding)],
    ["Created", formatDateTime(booking.created_at)],
  ];

  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="t-h2">{booking.reference}</h1>
        <Status value={booking.status} />
        {booking.confirmation === "pending" && <Status value="pending confirmation" />}
        {booking.confirmation === "declined" && <Status value="declined" />}
      </header>
      <dl className="plate grid gap-x-8 sm:grid-cols-2">
        {info.map(([label, value], i) => (
          <div key={`${label}-${i}`} className="flex justify-between gap-3 border-b border-rule py-1">
            <dt className="min-w-0 text-muted">{label}</dt>
            <dd className="nums min-w-0 whitespace-pre-line text-right [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>

      {booking.confirmation === "pending" && (booking.status === "deposit_paid" || booking.status === "paid") && (
        <section className="plate max-w-[640px]">
          <h2 className="t-label mb-3">Deposit paid, awaiting your decision</h2>
          <p className="t-small mb-3">
            Confirm the date, or decline it. Declining cancels the booking and emails the guest. Then refund the deposit in PayPal.
          </p>
          <div className="flex flex-wrap gap-3">
            <ActionForm action={decideBooking.bind(null, booking.id, "confirmed")} confirm="Confirm this date?">
              <button type="submit" className="btn btn-primary">
                Confirm date
              </button>
            </ActionForm>
            <ActionForm action={decideBooking.bind(null, booking.id, "declined")} confirm="Decline this request? The guest is emailed and you must refund the deposit in PayPal.">
              <button type="submit" className="btn">
                Decline and refund
              </button>
            </ActionForm>
          </div>
        </section>
      )}

      <section className="grid gap-2">
        <h2 className="t-label">Payments</h2>
        {payments.length === 0 ? (
          <p className="t-small">No payment link yet.</p>
        ) : (
          <Table head={["Receipt", "Purpose", "Amount", "Status", "Order id", "Capture id", "Refunded", "Link expires"]}>
            {payments.map((p) => (
              <tr key={p.id}>
                <td>{p.receipt_number ?? "—"}</td>
                <td>{p.purpose}</td>
                <td className="nums">
                  {formatPrice(p.amount)} {p.currency}
                </td>
                <td>
                  <Status value={p.status} />
                </td>
                <td className="[overflow-wrap:anywhere]">{p.provider_order_id ?? "—"}</td>
                <td className="[overflow-wrap:anywhere]">{p.provider_capture_id ?? "—"}</td>
                <td className="nums">{p.refunded_amount ? formatPrice(p.refunded_amount) : "—"}</td>
                <td>{p.paid_at ? `paid ${formatDateTime(p.paid_at)}` : formatDateTime(p.expires_at)}</td>
              </tr>
            ))}
          </Table>
        )}
      </section>

      {!closed && owed && (
        <section className="plate max-w-[640px]">
          <h2 className="t-label mb-3">
            {booking.status === "requested"
              ? "Confirm and send payment link"
              : paid > 0
                ? "Send balance payment link"
                : "Send a new payment link"}
          </h2>
          <ActionForm action={sendLink.bind(null, booking.id)}>
            {paid === 0 &&
              (booking.lines.length > 0 ? (
                <fieldset className="grid gap-3">
                  <legend className="field-label">Confirm each line (EUR). The total is their sum.</legend>
                  {booking.lines.map((line, i) => (
                    <label key={i} className="field">
                      <span>
                        {line.label}
                        {line.note ? ` (${line.note})` : ""}
                      </span>
                      <input className="input" type="number" name={`line_${i}`} step="0.01" required defaultValue={line.amount ?? ""} />
                    </label>
                  ))}
                </fieldset>
              ) : (
                <label className="field">
                  <span>Confirmed total (EUR)</span>
                  <input className="input" type="number" name="total" min="0.01" step="0.01" required defaultValue={booking.total ?? ""} />
                </label>
              ))}
            <label className="field">
              <span>Charge now</span>
              <select
                className="input"
                name="charge"
                defaultValue={paid === 0 && isActivity && suggested?.purpose !== "full" ? "deposit" : "outstanding"}
              >
                <option value="outstanding">Everything still owed</option>
                {paid === 0 && <option value="deposit">30% deposit (full if within 7 days)</option>}
                <option value="custom">Another amount</option>
              </select>
            </label>
            <label className="field">
              <span>Other amount (EUR, only for “another amount”)</span>
              <input className="input" type="number" name="amount" min="0.01" step="0.01" />
            </label>
            <p className="t-small">Earlier unpaid links stop working. The new link lasts 7 days at most.</p>
            <button type="submit" className="btn btn-primary">
              {paid > 0 ? "Email balance link" : booking.status === "requested" ? "Confirm and email link" : "Email new link"}
            </button>
          </ActionForm>
        </section>
      )}

      <div className="grid max-w-[640px] gap-6">
        <ActionForm action={changeStatus.bind(null, booking.id)} confirm="Change the booking status?">
          <label className="field">
            <span>Status</span>
            <select key={booking.status} className="input" name="status" defaultValue={booking.status}>
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn">
            Save status
          </button>
        </ActionForm>
        <ActionForm action={saveNotes.bind(null, booking.id)}>
          <label className="field">
            <span>Private notes</span>
            <textarea className="input" name="admin_notes" defaultValue={booking.admin_notes ?? ""} maxLength={4000} />
          </label>
          <button type="submit" className="btn">
            Save notes
          </button>
        </ActionForm>
      </div>
    </div>
  );
}
