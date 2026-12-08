import Link from "next/link";
import { Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db, rows } from "@/lib/admin/queries";
import { formatPrice } from "@/lib/money";
import { itemPath } from "@/lib/paths";
import { tbcFields } from "@/lib/tbc";
import type { Category, Item, ItemType } from "@/lib/types";

type Row = Item & { category: Category };

const GROUPS: [ItemType, string][] = [
  ["activity", "Activities"],
  ["service", "Services"],
  ["stay", "Stays"],
  ["vehicle", "Vehicles"],
];

export default async function Items() {
  await requireAdmin();
  const items = await rows<Row[]>(db().from("items").select("*, category:categories!items_category_id_fkey (*)").order("sort_order").order("title"));
  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="t-h2">Items</h1>
        <Link href="/admin/items/new" className="btn btn-primary">
          New item
        </Link>
      </header>
      {GROUPS.map(([type, title]) => (
        <section key={type} className="grid gap-2">
          <h2 className="t-label">{title}</h2>
          <Table head={["Title", "Class", "Price", "State", "Still TBC", "Video", "Page"]}>
            {items
              .filter((i) => i.type === type)
              .map((i) => (
                <tr key={i.id}>
                  <td>
                    <Link href={`/admin/items/${i.id}`} className="link">
                      {i.title}
                    </Link>
                  </td>
                  <td>{i.category.name}</td>
                  <td className="nums">{i.price === null ? (i.type === "activity" ? "TBC" : "On request") : formatPrice(i.price)}</td>
                  <td>
                    {i.is_published ? "Published" : "Draft"}
                    {i.is_placeholder ? " · placeholder" : ""}
                  </td>
                  <td>{tbcFields(i).join(", ") || "—"}</td>
                  <td>{i.youtube_url ? "Yes" : "—"}</td>
                  <td>
                    {i.is_published ? (
                      <Link href={itemPath(i)} className="link">
                        View
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
          </Table>
        </section>
      ))}
    </div>
  );
}
