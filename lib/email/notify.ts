import "server-only";
import { formatDate, formatDateTime } from "@/lib/dates";
import { siteUrl } from "@/lib/env";
import { currencyName, formatPrice, fromCents, toCents } from "@/lib/money";
import { addOnNames } from "@/lib/booking/lines";
import { adminDb } from "@/lib/supabase/admin";
import type { Booking, Enquiry, Payment, PaymentPurpose } from "@/lib/types";
import { sendEmail } from "./send";
import { render } from "./templates";

type BookingWithItem = Booking & { item: { title: string }; bundled: { title: string } | null; payments: Payment[] };

async function loadBooking(id: string): Promise<BookingWithItem> {
  const { data, error } = await adminDb()
    .from("bookings")
    .select("*, item:items!bookings_item_id_fkey (title), bundled:items!bookings_package_item_id_fkey (title), payments (*)")
    .eq("id", id)
    .single();
  if (error) throw new Error(error.message);
  return data as unknown as BookingWithItem;
}

const adminAddress = () => process.env.ADMIN_NOTIFY_EMAIL;

function rows(b: BookingWithItem): [string, string][] {
  const list: [string, string][] = [
    ["Reference", b.reference],
    ["Experience", b.item.title],
    ["Date", b.end_date && b.end_date !== b.date ? `${formatDate(b.date)} to ${formatDate(b.end_date)}` : formatDate(b.date)],
    ["Guests", String(b.guests)],
  ];
  if (b.bundled) list.push(["Package with", b.bundled.title]);
  const extras = addOnNames(b, b.bundled?.title);
  if (extras.length) list.push(["Add-ons", extras.join(", ")]);
  if (b.hotel) list.push(["Hotel", b.hotel]);
  if (b.pickup_time) list.push(["Pickup time", b.pickup_time]);
  return list;
}

const paidSoFar = (payments: Payment[]) =>
  fromCents(
    payments
      .filter((p) => ["paid", "partially_refunded", "refunded"].includes(p.status))
      .reduce((sum, p) => sum + toCents(p.amount) - toCents(p.refunded_amount), 0),
  );

/** Swallows errors: notifications are best effort. */
async function safely(label: string, work: () => Promise<unknown>) {
  try {
    await work();
  } catch (error) {
    console.error(`[notify ${label}]`, error instanceof Error ? error.message : error);
  }
}

export const notifyPaymentReceived = (bookingId: string, paymentId: string) =>
  safely("payment", async () => {
    const b = await loadBooking(bookingId);
    const payment = b.payments.find((p) => p.id === paymentId);
    if (!payment) return;
    const paid = paidSoFar(b.payments);
    const balance = Math.max(0, fromCents(toCents(b.total ?? 0) - toCents(paid)));
    const open = b.status === "paid" || b.status === "deposit_paid";
    const summary: [string, string][] = [
      ["Receipt number", payment.receipt_number ?? "—"],
      ["Date paid", formatDateTime(payment.paid_at ?? new Date().toISOString())],
      ["Currency", currencyName(payment.currency)],
      ["Transaction ID", payment.provider_capture_id ?? "—"],
      ["Received from", b.contact.name],
      ...rows(b),
      ["Total", formatPrice(b.total ?? 0)],
      ["Received now", formatPrice(payment.amount)],
      ["Balance to pay", formatPrice(balance)],
    ];
    await sendEmail(
      render(
        b.contact.email,
        {
          subject: open
            ? `Your booking is confirmed (${b.reference}), receipt ${payment.receipt_number}`
            : `Your payment receipt ${payment.receipt_number} (${b.reference})`,
          heading: open ? "Your day is booked." : "We received your payment.",
          paragraphs: [
            `Dear ${b.contact.name},`,
            !open
              ? "A planner will contact you about this booking."
              : balance > 0
                ? "Your deposit is paid. We will email you a secure link for the balance about 7 days before the date."
                : "Your booking is paid in full. A planner will be in touch with the final details.",
          ],
          rows: [...summary, ["Issued by", "PrimaLuxGo Co ltd, Mauritius"]],
        },
        `paid-${paymentId}`,
      ),
    );
    const admin = adminAddress();
    if (admin) {
      await sendEmail(
        render(
          admin,
          {
            subject: `${open ? "Payment received" : "CHECK: payment on a closed booking"} ${b.reference}`,
            heading: `Payment of ${formatPrice(payment.amount)} received`,
            paragraphs: [`Booking status: ${b.status}`],
            rows: [...summary, ["Guest", `${b.contact.name}\n${b.contact.email}\n${b.contact.phone ?? ""}`]],
            action: { label: "Open booking", url: `${siteUrl()}/admin/bookings/${b.id}` },
          },
          `paid-admin-${paymentId}`,
        ),
      );
    }
  });

export const notifyBookingRequested = (bookingId: string) =>
  safely("request", async () => {
    const b = await loadBooking(bookingId);
    await sendEmail(
      render(b.contact.email, {
        subject: `We received your request (${b.reference})`,
        heading: "Your request is with a planner.",
        paragraphs: [
          `Dear ${b.contact.name},`,
          "Nothing has been charged. A planner will check availability and the final price, then email you a secure payment link.",
        ],
        rows: rows(b),
      }),
    );
    const admin = adminAddress();
    if (admin) {
      await sendEmail(
        render(admin, {
          subject: `New booking request ${b.reference}`,
          heading: "A request is waiting for confirmation",
          paragraphs: b.notes ? [`Guest note: ${b.notes}`] : [],
          rows: [...rows(b), ["Guest", `${b.contact.name}\n${b.contact.email}\n${b.contact.phone ?? ""}`]],
          action: { label: "Open booking", url: `${siteUrl()}/admin/bookings/${b.id}` },
        }),
      );
    }
  });

/** Returns true when the provider accepted the message. */
export async function sendPaymentLink(input: {
  bookingId: string;
  url: string;
  amount: number;
  purpose: PaymentPurpose;
  expiresAt: string;
}): Promise<boolean> {
  try {
    const b = await loadBooking(input.bookingId);
    const what = { deposit: "deposit", balance: "balance", full: "payment" }[input.purpose];
    return await sendEmail(
      render(b.contact.email, {
        subject: `Your secure ${what} link (${b.reference})`,
        heading: input.purpose === "balance" ? "Your balance is ready to pay." : "Your booking is ready to pay.",
        paragraphs: [
          `Dear ${b.contact.name},`,
          `Please pay ${formatPrice(input.amount)} on our secure page. The link works once and expires on ${formatDateTime(input.expiresAt)} (Mauritius time).`,
        ],
        rows: [...rows(b), ["Total", formatPrice(b.total ?? 0)], ["Due now", formatPrice(input.amount)]],
        action: { label: `Pay ${formatPrice(input.amount)}`, url: input.url },
      }),
    );
  } catch (error) {
    console.error("[notify link]", error instanceof Error ? error.message : error);
    return false;
  }
}

export const notifyEnquiry = (enquiry: Omit<Enquiry, "id" | "status" | "created_at">, itemTitle?: string) =>
  safely("enquiry", async () => {
    const details: [string, string][] = [];
    if (itemTitle) details.push(["About", itemTitle]);
    if (enquiry.date_from) details.push(["From", formatDate(enquiry.date_from)]);
    if (enquiry.date_to) details.push(["To", formatDate(enquiry.date_to)]);
    if (enquiry.guests) details.push(["Guests", String(enquiry.guests)]);
    // The guest's copy leaves out their free text, so the form cannot be used to
    // send arbitrary messages to other people's inboxes.
    const message: [string, string][] = enquiry.message ? [["Message", enquiry.message]] : [];

    await sendEmail(
      render(enquiry.contact.email, {
        subject: "We received your message",
        heading: "Thank you. A planner will reply.",
        paragraphs: [`Dear ${enquiry.contact.name},`, "Your message has reached us and a planner will reply by email."],
        rows: details,
      }),
    );
    const admin = adminAddress();
    if (admin) {
      await sendEmail(
        render(admin, {
          subject: `New enquiry${itemTitle ? `: ${itemTitle}` : ""}`,
          heading: "A new enquiry",
          paragraphs: [],
          rows: [
            ["Guest", `${enquiry.contact.name}\n${enquiry.contact.email}\n${enquiry.contact.phone ?? ""}`],
            ...details,
            ...message,
          ],
          action: { label: "Open enquiries", url: `${siteUrl()}/admin/enquiries` },
        }),
      );
    }
  });
