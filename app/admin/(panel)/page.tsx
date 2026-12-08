import Link from "next/link";
import { Status, Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db, rows } from "@/lib/admin/queries";
import { addDays, formatDate, todayInMauritius } from "@/lib/dates";

type Row = { id: string; reference: string; date: string; status: string; contact: { name: string }; item: { title: string } };

const SELECT = "id, reference, date, status, contact, item:items!bookings_item_id_fkey (title)";

function Bookings({ title, list, empty }: { title: string; list: Row[]; empty: string }) {
  return (
    <section className="grid gap-2">
      <h2 className="t-label">
        {title} ({list.length})
      </h2>
      {list.length === 0 ? (
        <p className="t-small">{empty}</p>
      ) : (
        <Table head={["Reference", "Date", "Item", "Guest", "Status"]}>
          {list.map((b) => (
            <tr key={b.id}>
              <td>
                <Link className="link" href={`/admin/bookings/${b.id}`}>
                  {b.reference}
                </Link>
              </td>
              <td>{formatDate(b.date)}</td>
              <td>{b.item.title}</td>
              <td>{b.contact.name}</td>
              <td>
                <Status value={b.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}
    </section>
  );
}

export default async function Overview() {
  await requireAdmin();
  const today = todayInMauritius();
  const [requests, balances, review, duplicates, enquiries] = await Promise.all([
    rows<Row[]>(db().from("bookings").select(SELECT).eq("status", "requested").order("date")),
    rows<Row[]>(
      db().from("bookings").select(SELECT).eq("status", "deposit_paid").lte("date", addDays(today, 10)).order("date"),
    ),
    rows<{ id: string; booking_id: string; status: string }[]>(
      db().from("payments").select("id, booking_id, status").in("status", ["review", "pending", "capturing"]),
    ),
    rows<{ id: string; payment: { booking_id: string } | null }[]>(
      db().from("payment_events").select("id, payment:payments (booking_id)").eq("type", "duplicate_capture"),
    ),
    rows<{ id: string }[]>(db().from("enquiries").select("id").eq("status", "new")),
  ]);

  return (
    <div className="grid gap-8">
      <h1 className="t-h2">Overview</h1>
      <p>
        <Link href="/admin/enquiries" className="link">
          {enquiries.length} new {enquiries.length === 1 ? "enquiry" : "enquiries"}
        </Link>
      </p>
      {(review.length > 0 || duplicates.length > 0) && (
        <section className="notice notice-error">
          <h2 className="t-label">Payments to check in PayPal</h2>
          <ul>
            {review.map((p) => (
              <li key={p.id}>
                <Link className="link" href={`/admin/bookings/${p.booking_id}`}>
                  Payment {p.status}
                </Link>
              </li>
            ))}
            {duplicates.map((d) => (
              <li key={d.id}>
                <Link className="link" href={`/admin/bookings/${d.payment?.booking_id}`}>
                  Second capture received ({d.id.replace("duplicate:", "")}): refund it
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Bookings title="Requests to confirm" list={requests} empty="No requests are waiting." />
      <Bookings title="Balances to collect (date within 10 days)" list={balances} empty="No balance is due soon." />
    </div>
  );
}
