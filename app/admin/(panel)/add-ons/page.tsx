import { ActionForm } from "@/components/admin/ActionForm";
import { Check, Select, Text } from "@/components/admin/fields";
import { requireAdmin } from "@/lib/admin/auth";
import { db, rows } from "@/lib/admin/queries";
import type { AddOn, PackageRule } from "@/lib/types";
import { deleteRow, savePackageRule, saveRow } from "../offers/actions";

function AddOnForm({ addOn }: { addOn?: AddOn }) {
  return (
    <ActionForm action={saveRow.bind(null, "add_ons", addOn?.id ?? null)} resetOnSuccess={!addOn}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Text label="Name" name="name" required defaultValue={addOn?.name} />
        <Text label="Slug" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={addOn?.slug} />
        <Text label="Price in EUR (empty = TBC)" name="price" type="number" min="0" step="0.01" defaultValue={addOn?.price ?? ""} />
        <Select
          label="Charged"
          name="price_unit"
          defaultValue={addOn?.price_unit ?? ""}
          options={[
            ["", "TBC"],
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
  const [list, rule] = await Promise.all([
    rows<AddOn[]>(db().from("add_ons").select("*").order("sort_order")),
    rows<PackageRule>(db().from("package_rules").select("*").single()),
  ]);
  return (
    <div className="grid max-w-[720px] gap-6">
      <h1 className="t-h2">Add-ons</h1>
      <section className="plate grid gap-3" aria-labelledby="package-h">
        <h2 id="package-h" className="t-label">
          Package discount: cruise with a thrill on the water
        </h2>
        <p className="t-small">Taken off the two activities together. Leave both empty while it is TBC.</p>
        <ActionForm action={savePackageRule}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Discount type"
              name="discount_type"
              defaultValue={rule.discount_type ?? ""}
              options={[
                ["", "TBC"],
                ["percent", "Percentage"],
                ["fixed", "Fixed amount in EUR"],
              ]}
            />
            <Text label="Discount value" name="discount_value" type="number" min="0.01" step="0.01" defaultValue={rule.discount_value ?? ""} />
          </div>
          <button type="submit" className="btn">
            Save package discount
          </button>
        </ActionForm>
      </section>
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
