import { UNIT_LABEL } from "@/lib/pricing";
import type { Category, Item } from "@/lib/types";
import { saveItem } from "@/app/admin/(panel)/items/actions";
import { ActionForm } from "./ActionForm";
import { Area, Check, Select, Text } from "./fields";

const AREA_OPTIONS = ["north", "north-west", "west", "south-west", "le-morne", "south-east", "east", "central"];

export function ItemForm({ item, categories }: { item?: Item; categories: Category[] }) {
  const classes = categories.filter((c) => c.kind !== "moment" && c.kind !== "subcategory");
  const subcategories = categories.filter((c) => c.kind === "subcategory");
  const parentName = (id: string | null) => categories.find((c) => c.id === id)?.name;
  return (
    <ActionForm action={saveItem.bind(null, item?.id ?? null)} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Type"
          name="type"
          defaultValue={item?.type ?? "activity"}
          // New items are activities. Transfers are priced from data/transport.json and Stays are coming soon.
          options={item && item.type !== "activity" ? [[item.type, item.type === "service" ? "Airport transfers" : "Stay"]] : [["activity", "Activity"]]}
        />
        <Select
          label="Class (must match the type)"
          name="category_id"
          defaultValue={item?.category_id}
          options={classes.map((c) => [c.id, c.name])}
        />
        <Select
          label="Sub-category (activities)"
          name="subcategory_id"
          defaultValue={item?.subcategory_id ?? ""}
          options={[
            ["", "None"],
            ...subcategories.map((c): [string, string] => [c.id, `${parentName(c.parent_id)} › ${c.name}`]),
          ]}
        />
        <Select
          label="Status"
          name="status"
          defaultValue={item?.status ?? "live"}
          options={[
            ["live", "Live"],
            ["coming_soon", "Coming soon"],
          ]}
        />
        <Select
          label="Booking mode"
          name="request_only"
          defaultValue={item?.request_only == null ? "" : String(item.request_only)}
          options={[
            ["", "TBC (treated as request to book)"],
            ["false", "Instant book: pay online"],
            ["true", "Request to book: planner confirms"],
          ]}
        />
        <Text label="Title" name="title" required maxLength={160} defaultValue={item?.title} />
        <Text label="Web address (slug)" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={item?.slug} />
      </div>
      <Text label="Summary (one line)" name="summary" maxLength={300} defaultValue={item?.summary} />
      <Area label="Description" name="description" rows={6} defaultValue={item?.description} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Text label="Price in EUR (empty = TBC or on request)" name="price" type="number" min="0" step="0.01" defaultValue={item?.price ?? ""} />
        <Select
          label="Price unit"
          name="price_unit"
          defaultValue={item?.price_unit ?? ""}
          options={[["", "TBC"], ...Object.entries(UNIT_LABEL)]}
        />
        <Text label="Duration (empty = TBC)" name="duration" placeholder="4 hours" defaultValue={item?.duration ?? ""} />
        <Text label="Maximum guests (empty = TBC)" name="max_guests" type="number" min="1" max="500" defaultValue={item?.max_guests ?? ""} />
        <Text label="Location name" name="location_name" defaultValue={item?.location_name ?? ""} />
        <Select
          label="Coast (also the dot on the map)"
          name="area"
          defaultValue={item?.area ?? ""}
          options={[["", "TBC / none"], ...AREA_OPTIONS.map((a): [string, string] => [a, a])]}
        />
      </div>
      <Text label="YouTube link (empty hides the Watch section)" name="youtube_url" type="url" defaultValue={item?.youtube_url ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Area label="Included (one per line)" name="inclusions" rows={5} defaultValue={item?.inclusions.join("\n")} />
        <Area label="Not included (one per line)" name="exclusions" rows={5} defaultValue={item?.exclusions.join("\n")} />
      </div>
      <Text label="Order in lists (low first)" name="sort_order" type="number" min="0" defaultValue={item?.sort_order ?? 100} />
      <fieldset className="grid gap-2">
        <legend className="field-label">Publishing and booking</legend>
        <Check label="Published (visible on the site)" name="is_published" defaultChecked={item?.is_published ?? false} />
        <Check label="Enquiry only: form, no online payment (always on for stays)" name="enquiry_only" defaultChecked={item?.enquiry_only} />
        <Check
          label="Placeholder content (labelled “Sample”, hidden from search engines, never sold with live PayPal)"
          name="is_placeholder"
          defaultChecked={item?.is_placeholder ?? false}
        />
      </fieldset>
      <button type="submit" className="btn btn-primary">
        {item ? "Save item" : "Create item"}
      </button>
    </ActionForm>
  );
}
