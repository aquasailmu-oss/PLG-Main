import { formatPrice } from "@/lib/money";
import { UNIT_LABEL } from "@/lib/pricing";
import type { Item } from "@/lib/types";

export function Price({ item }: { item: Pick<Item, "type" | "price" | "price_unit"> }) {
  // An experience with no price yet is TBC; other things are priced on request.
  if (item.price === null) return <>{item.type === "activity" ? "Price TBC" : "Price on request"}</>;
  return (
    <>
      From <strong>{formatPrice(item.price)}</strong>{" "}
      {item.price_unit ? UNIT_LABEL[item.price_unit] : "(per person or per group: TBC)"}
    </>
  );
}
