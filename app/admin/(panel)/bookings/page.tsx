import Link from "next/link";
import { Status, Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db, rows } from "@/lib/admin/queries";
import { BOOKING_STATUSES } from "@/lib/admin/statuses";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import type { Booking } from "@/lib/types";

type Row = Booking & { item: { title: string } };

export default async function Bookings({ searchParams }: PageProps<"/admin/bookings">) {
  await requireAdmin();
  const raw = (await searchParams).status;
  const status = BOOKING_STATUSES.find((s) => s === raw);
  let query = db().from("bookings").select("*, item:items!bookings_item_id_fkey (title)").order("created_at", { ascending: false }).limit(200);
  if (status) query = query.eq("status", status);
  const list = await rows<Row[]>(query);

  return (
    <div className="grid gap-4">
      <h1 className="t-h2">Bookings</h1>
      <nav aria-label="Filter by status">
        <ul className="flex list-none flex-wrap gap-2 p-0">
          {[undefined, ...BOOKING_STATUSES].map((s) => (
            <li key={s ?? "all"}>
              <Link
                href={s ? `/admin/bookings?status=${s}` : "/admin/bookings"}
                className={`btn ${s === status ? "btn-primary" : ""}`}
                aria-current={s === status ? "page" : undefined}
              >
                {s?.replace(/_/g, " ") ?? "all"}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {list.length === 0 ? (
        <p className="t-small">No bookings.</p>
      ) : (
        <Table head={["Reference", "Created", "Date", "Item", "Guest", "Total", "Status"]}>
          {list.map((b) => (
            <tr key={b.id}>
              <td>
                <Link className="link" href={`/admin/bookings/${b.id}`}>
                  {b.reference}
                </Link>
              </td>
              <td>{formatDateTime(b.created_at)}</td>
              <td>{formatDate(b.date)}</td>
              <td>{b.item.title}</td>
              <td>{b.contact.name}</td>
              <td className="nums">{b.total === null ? "—" : formatPrice(b.total)}</td>
              <td>
                <Status value={b.status} />
                {b.status === "awaiting_payment" && b.hold_expires_at && new Date(b.hold_expires_at) < new Date() && (
                  <span className="t-small block">hold expired</span>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
