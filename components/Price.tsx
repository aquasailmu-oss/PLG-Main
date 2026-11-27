import { formatPrice } from "@/lib/money";
import { UNIT_LABEL } from "@/lib/pricing";
import type { Item } from "@/lib/types";

export function Price({ item }: { item: Pick<Item, "price" | "price_unit"> }) {
  if (item.price === null) return <>Price on request</>;
  return (
    <>
      From <strong>{formatPrice(item.price)}</strong> {UNIT_LABEL[item.price_unit]}
    </>
  );
}
