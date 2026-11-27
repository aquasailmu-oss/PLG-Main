import { ItemForm } from "@/components/admin/ItemForm";
import { requireAdmin } from "@/lib/admin/auth";
import { db, rows } from "@/lib/admin/queries";
import type { Category } from "@/lib/types";

export default async function NewItem() {
  await requireAdmin();
  const categories = await rows<Category[]>(db().from("categories").select("*").order("sort_order"));
  return (
    <div className="grid max-w-[860px] gap-4">
      <h1 className="t-h2">New item</h1>
      <p className="t-small">Pictures, questions and dates can be added after the item is created.</p>
      <div className="plate">
        <ItemForm categories={categories} />
      </div>
    </div>
  );
}
