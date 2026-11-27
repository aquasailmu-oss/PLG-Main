import { UNIT_LABEL } from "@/lib/pricing";
import type { Category, Item } from "@/lib/types";
import { saveItem } from "@/app/admin/(panel)/items/actions";
import { ActionForm } from "./ActionForm";
import { Area, Check, Select, Text } from "./fields";

const AREA_OPTIONS = ["north", "north-west", "west", "south-west", "le-morne", "south-east", "east", "central"];

export function ItemForm({ item, categories }: { item?: Item; categories: Category[] }) {
  const classes = categories.filter((c) => c.kind !== "moment");
  return (
    <ActionForm action={saveItem.bind(null, item?.id ?? null)} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Type"
          name="type"
          defaultValue={item?.type ?? "activity"}
          options={[
            ["activity", "Activity"],
            ["service", "Service"],
            ["stay", "Stay"],
            ["vehicle", "Vehicle"],
          ]}
        />
        <Select
          label="Class (must match the type)"
          name="category_id"
          defaultValue={item?.category_id}
          options={classes.map((c) => [c.id, c.name])}
        />
        <Text label="Title" name="title" required maxLength={160} defaultValue={item?.title} />
        <Text label="Web address (slug)" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={item?.slug} />
      </div>
      <Text label="Summary (one line)" name="summary" maxLength={300} defaultValue={item?.summary} />
      <Area label="Description" name="description" rows={6} defaultValue={item?.description} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Text label="Price in EUR (empty = on request)" name="price" type="number" min="0" step="0.01" defaultValue={item?.price ?? ""} />
        <Select label="Price unit" name="price_unit" defaultValue={item?.price_unit ?? "per_person"} options={Object.entries(UNIT_LABEL)} />
        <Text label="Duration" name="duration" placeholder="4 hours" defaultValue={item?.duration ?? ""} />
        <Text label="Maximum guests (seats)" name="max_guests" type="number" min="1" max="500" defaultValue={item?.max_guests ?? ""} />
        <Text label="Location name" name="location_name" defaultValue={item?.location_name ?? ""} />
        <Select
          label="Area on the map"
          name="area"
          defaultValue={item?.area ?? ""}
          options={[["", "None"], ...AREA_OPTIONS.map((a): [string, string] => [a, a])]}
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
        <Check label="Request only: a planner confirms before payment" name="request_only" defaultChecked={item?.request_only} />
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
