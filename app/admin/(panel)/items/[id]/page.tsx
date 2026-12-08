import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm } from "@/components/admin/ActionForm";
import { Area, Check, Text } from "@/components/admin/fields";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { ItemForm } from "@/components/admin/ItemForm";
import { Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db, rows } from "@/lib/admin/queries";
import { imageUrl } from "@/lib/data";
import { formatDate, todayInMauritius } from "@/lib/dates";
import { itemPath } from "@/lib/paths";
import { tbcFields } from "@/lib/tbc";
import type { AddOn, Availability, Category, Faq, Item, ItemImage } from "@/lib/types";
import {
  deleteAvailability,
  deleteFaq,
  deleteImage,
  deleteItem,
  saveAvailability,
  saveFaq,
  saveLinks,
  updateImage,
} from "../actions";

type Detail = Item & {
  images: ItemImage[];
  faqs: Faq[];
  availability: Availability[];
  moments: { category_id: string }[];
  addons: { add_on_id: string }[];
};

export default async function EditItem({ params }: PageProps<"/admin/items/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [item, categories, addOns] = await Promise.all([
    rows<Detail | null>(
      db()
        .from("items")
        .select(
          "*, images:item_images (*), faqs (*), availability (*), moments:item_moments (category_id), addons:item_add_ons (add_on_id)",
        )
        .eq("id", id)
        .maybeSingle(),
    ),
    rows<Category[]>(db().from("categories").select("*").order("sort_order")),
    rows<AddOn[]>(db().from("add_ons").select("*").order("sort_order")),
  ]);
  if (!item) notFound();

  const images = [...item.images].sort((a, b) => a.sort_order - b.sort_order);
  const faqs = [...item.faqs].sort((a, b) => a.sort_order - b.sort_order);
  const today = todayInMauritius();
  const dates = item.availability.filter((a) => a.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const bookable = item.type === "activity" || item.type === "service";

  return (
    <div className="grid max-w-[860px] gap-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="t-h2">{item.title}</h1>
        {item.is_published && (
          <Link href={itemPath(item)} className="btn">
            View page
          </Link>
        )}
      </header>
      {tbcFields(item).length > 0 && <p className="notice">Still TBC: {tbcFields(item).join(", ")}.</p>}
      <section className="plate" aria-label="Details">
        <ItemForm key={item.id} item={item} categories={categories} />
      </section>

      <section className="plate grid gap-4" aria-labelledby="pictures-h">
        <h2 id="pictures-h" className="t-label">
          Pictures (the first is the cover)
        </h2>
        {images.map((image) => (
          <div key={image.id} className="grid items-start gap-3 border-b border-rule pb-4 sm:grid-cols-[160px_1fr]">
            <span className="relative block aspect-[4/3]">
              <Image src={imageUrl(image.path)} alt={image.alt} fill sizes="160px" className="object-cover" />
            </span>
            <div className="grid gap-2">
              <ActionForm action={updateImage.bind(null, image.id)}>
                <Text label="Alt text" name="alt" defaultValue={image.alt} required />
                <Text label="Order" name="sort_order" type="number" min="0" defaultValue={image.sort_order} />
                <button type="submit" className="btn">
                  Save picture
                </button>
              </ActionForm>
              <ActionForm action={deleteImage.bind(null, image.id)} confirm="Remove this picture?">
                <button type="submit" className="btn btn-danger">
                  Remove
                </button>
              </ActionForm>
            </div>
          </div>
        ))}
        <ImageUpload itemId={item.id} />
      </section>

      <section className="plate grid gap-3" aria-labelledby="dates-h">
        <h2 id="dates-h" className="t-label">
          Availability and blackout dates
        </h2>
        <p className="t-small">
          Dates are open unless listed. Capacity is the total number of guests for that day; 0 blacks the date out.
        </p>
        {dates.length > 0 && (
          <Table head={["Date", "Capacity", ""]}>
            {dates.map((a) => (
              <tr key={a.id}>
                <td>{formatDate(a.date)}</td>
                <td>{a.capacity === 0 ? "Blacked out" : a.capacity}</td>
                <td>
                  <ActionForm action={deleteAvailability.bind(null, a.id)}>
                    <button type="submit" className="btn" aria-label={`Reopen ${formatDate(a.date)}`}>
                      Remove
                    </button>
                  </ActionForm>
                </td>
              </tr>
            ))}
          </Table>
        )}
        <ActionForm action={saveAvailability.bind(null, item.id)} resetOnSuccess>
          <div className="grid gap-3 sm:grid-cols-3">
            <Text label="From" name="from" type="date" min={today} required />
            <Text label="To (optional)" name="to" type="date" min={today} />
            <Text label="Capacity (0 = blackout)" name="capacity" type="number" min="0" defaultValue={0} required />
          </div>
          <button type="submit" className="btn">
            Set dates
          </button>
        </ActionForm>
      </section>

      <section className="plate grid gap-4" aria-labelledby="faq-h">
        <h2 id="faq-h" className="t-label">
          Questions and answers
        </h2>
        {faqs.map((faq) => (
          <div key={faq.id} className="grid gap-2 border-b border-rule pb-4">
            <ActionForm action={saveFaq.bind(null, item.id, faq.id)}>
              <Text label="Question" name="question" defaultValue={faq.question} required />
              <Area label="Answer" name="answer" defaultValue={faq.answer} required />
              <Text label="Order" name="sort_order" type="number" min="0" defaultValue={faq.sort_order} />
              <button type="submit" className="btn">
                Save question
              </button>
            </ActionForm>
            <ActionForm action={deleteFaq.bind(null, faq.id)} confirm="Remove this question?">
              <button type="submit" className="btn btn-danger">
                Remove
              </button>
            </ActionForm>
          </div>
        ))}
        <ActionForm action={saveFaq.bind(null, item.id, null)} resetOnSuccess>
          <Text label="New question" name="question" required />
          <Area label="Answer" name="answer" required />
          <input type="hidden" name="sort_order" value={faqs.length + 1} />
          <button type="submit" className="btn">
            Add question
          </button>
        </ActionForm>
      </section>

      {item.type === "activity" && (
        <section className="plate grid gap-3" aria-labelledby="moments-h">
          <h2 id="moments-h" className="t-label">
            Signature Moments
          </h2>
          <ActionForm action={saveLinks.bind(null, item.id, "moments")}>
            {categories
              .filter((c) => c.kind === "moment")
              .map((c) => (
                <Check
                  key={c.id}
                  label={c.name}
                  name="link"
                  value={c.id}
                  defaultChecked={item.moments.some((m) => m.category_id === c.id)}
                />
              ))}
            <button type="submit" className="btn">
              Save moments
            </button>
          </ActionForm>
        </section>
      )}

      {bookable && (
        <section className="plate grid gap-3" aria-labelledby="addons-h">
          <h2 id="addons-h" className="t-label">
            Add-ons offered
          </h2>
          <ActionForm action={saveLinks.bind(null, item.id, "addons")}>
            {addOns.map((a) => (
              <Check
                key={a.id}
                label={a.name}
                name="link"
                value={a.id}
                defaultChecked={item.addons.some((l) => l.add_on_id === a.id)}
              />
            ))}
            <button type="submit" className="btn">
              Save add-ons
            </button>
          </ActionForm>
        </section>
      )}

      <ActionForm action={deleteItem.bind(null, item.id)} confirm="Delete this item for good?">
        <button type="submit" className="btn btn-danger justify-self-start">
          Delete item
        </button>
      </ActionForm>
    </div>
  );
}
