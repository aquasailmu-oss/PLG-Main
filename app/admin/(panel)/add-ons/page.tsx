import { ActionForm } from "@/components/admin/ActionForm";
import { Check, Select, Text } from "@/components/admin/fields";
import { requireAdmin } from "@/lib/admin/auth";
import { db, rows } from "@/lib/admin/queries";
import type { AddOn } from "@/lib/types";
import { deleteRow, saveRow } from "../offers/actions";

function AddOnForm({ addOn }: { addOn?: AddOn }) {
  return (
    <ActionForm action={saveRow.bind(null, "add_ons", addOn?.id ?? null)} resetOnSuccess={!addOn}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Text label="Name" name="name" required defaultValue={addOn?.name} />
        <Text label="Slug" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={addOn?.slug} />
        <Text label="Price (EUR)" name="price" type="number" min="0" step="0.01" required defaultValue={addOn?.price} />
        <Select
          label="Charged"
          name="price_unit"
          defaultValue={addOn?.price_unit ?? "per_booking"}
          options={[
            ["per_booking", "per booking"],
            ["per_person", "per person"],
          ]}
        />
      </div>
      <Text label="Description" name="description" defaultValue={addOn?.description} />
      <Text label="Order" name="sort_order" type="number" min="0" defaultValue={addOn?.sort_order ?? 10} />
      <Check label="Published" name="is_published" defaultChecked={addOn?.is_published} />
      <Check label="Placeholder" name="is_placeholder" defaultChecked={addOn?.is_placeholder} />
      <button type="submit" className="btn">
        {addOn ? "Save add-on" : "Add add-on"}
      </button>
    </ActionForm>
  );
}

export default async function AddOns() {
  await requireAdmin();
  const list = await rows<AddOn[]>(db().from("add_ons").select("*").order("sort_order"));
  return (
    <div className="grid max-w-[720px] gap-6">
      <h1 className="t-h2">Add-ons</h1>
      <p className="t-small">Add-ons have no page of their own. Tick them on each activity or service.</p>
      {list.map((addOn) => (
        <section key={addOn.id} className="plate grid gap-3" aria-label={addOn.name}>
          <AddOnForm addOn={addOn} />
          <ActionForm action={deleteRow.bind(null, "add_ons", addOn.id)} confirm="Remove this add-on?">
            <button type="submit" className="btn btn-danger">
              Remove
            </button>
          </ActionForm>
        </section>
      ))}
      <section className="plate grid gap-3">
        <h2 className="t-label">New add-on</h2>
        <AddOnForm />
      </section>
    </div>
  );
}
