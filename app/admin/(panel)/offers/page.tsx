import { ActionForm } from "@/components/admin/ActionForm";
import { Check, Select, Text } from "@/components/admin/fields";
import { requireAdmin } from "@/lib/admin/auth";
import { db, rows } from "@/lib/admin/queries";
import type { Item, Offer } from "@/lib/types";
import { deleteRow, saveRow } from "./actions";

type Choice = Pick<Item, "id" | "title">;

function OfferForm({ offer, items }: { offer?: Offer; items: Choice[] }) {
  return (
    <ActionForm action={saveRow.bind(null, "offers", offer?.id ?? null)} resetOnSuccess={!offer}>
      <Select label="Points to" name="item_id" defaultValue={offer?.item_id} options={items.map((i) => [i.id, i.title])} />
      <Text label="Headline" name="headline" required defaultValue={offer?.headline} />
      <Text label="Description" name="description" defaultValue={offer?.description} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Text label="Badge" name="badge" defaultValue={offer?.badge ?? ""} />
        <Text label="Price from (EUR)" name="price_from" type="number" min="0" step="0.01" defaultValue={offer?.price_from ?? ""} />
        <Text label="Valid from" name="valid_from" type="date" defaultValue={offer?.valid_from ?? ""} />
        <Text label="Valid to" name="valid_to" type="date" defaultValue={offer?.valid_to ?? ""} />
        <Text label="Order" name="sort_order" type="number" min="0" defaultValue={offer?.sort_order ?? 10} />
      </div>
      <Check label="Published" name="is_published" defaultChecked={offer?.is_published} />
      <Check label="Placeholder" name="is_placeholder" defaultChecked={offer?.is_placeholder} />
      <button type="submit" className="btn">
        {offer ? "Save offer" : "Add offer"}
      </button>
    </ActionForm>
  );
}

export default async function Offers() {
  await requireAdmin();
  const [offers, items] = await Promise.all([
    rows<Offer[]>(db().from("offers").select("*").order("sort_order")),
    rows<Choice[]>(db().from("items").select("id, title").order("title")),
  ]);
  return (
    <div className="grid max-w-[720px] gap-6">
      <h1 className="t-h2">Offers</h1>
      {offers.map((offer) => (
        <section key={offer.id} className="plate grid gap-3" aria-label={offer.headline}>
          <OfferForm offer={offer} items={items} />
          <ActionForm action={deleteRow.bind(null, "offers", offer.id)} confirm="Remove this offer?">
            <button type="submit" className="btn btn-danger">
              Remove
            </button>
          </ActionForm>
        </section>
      ))}
      <section className="plate grid gap-3">
        <h2 className="t-label">New offer</h2>
        <OfferForm items={items} />
      </section>
    </div>
  );
}
