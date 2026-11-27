import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Status } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db, rows } from "@/lib/admin/queries";
import { formatDate, formatDateTime } from "@/lib/dates";
import type { Enquiry } from "@/lib/types";

type Row = Enquiry & { item: { title: string } | null };

async function setStatus(form: FormData) {
  "use server";
  await requireAdmin();
  const id = z.uuid().parse(form.get("id"));
  const status = z.enum(["new", "handled"]).parse(form.get("status"));
  const { error } = await db().from("enquiries").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
}

export default async function Enquiries() {
  await requireAdmin();
  const list = await rows<Row[]>(
    db().from("enquiries").select("*, item:items (title)").order("status", { ascending: false }).order("created_at", { ascending: false }).limit(200),
  );
  return (
    <div className="grid gap-4">
      <h1 className="t-h2">Enquiries</h1>
      {list.length === 0 && <p className="t-small">No enquiries yet.</p>}
      {list.map((e) => (
        <article key={e.id} className="card gap-2 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Status value={e.status} />
            <strong>{e.contact.name}</strong>
            <a href={`mailto:${e.contact.email}`} className="link">
              {e.contact.email}
            </a>
            {e.contact.phone && <span>{e.contact.phone}</span>}
          </div>
          <p className="t-small">
            {formatDateTime(e.created_at)} · {e.item?.title ?? "General"}
            {e.date_from ? ` · from ${formatDate(e.date_from)}` : ""}
            {e.date_to ? ` to ${formatDate(e.date_to)}` : ""}
            {e.guests ? ` · ${e.guests} guests` : ""}
          </p>
          <p className="whitespace-pre-line [overflow-wrap:anywhere]">{e.message}</p>
          <form action={setStatus}>
            <input type="hidden" name="id" value={e.id} />
            <input type="hidden" name="status" value={e.status === "new" ? "handled" : "new"} />
            <button type="submit" className="btn">
              {e.status === "new" ? "Mark handled" : "Reopen"}
            </button>
          </form>
        </article>
      ))}
    </div>
  );
}
