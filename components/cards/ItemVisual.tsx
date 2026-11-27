import Image from "next/image";
import { Art } from "@/components/art/Art";
import type { ArtName } from "@/lib/art-data";
import { imageUrl } from "@/lib/data";
import type { ItemCard } from "@/lib/types";

function artFor(item: ItemCard): ArtName {
  if (/catamaran|cruise/.test(item.slug)) return item.slug.includes("sunset") ? "sunset" : "catamaran";
  if (/snorkel/.test(item.slug)) return "snorkel";
  if (/hike/.test(item.slug)) return "hike";
  if (/helicopter/.test(item.slug)) return "helicopter";
  if (item.type === "vehicle" || /chauffeur/.test(item.slug)) return "chauffeur";
  if (item.category.slug === "ocean") return "archOcean";
  if (item.category.slug === "sky") return "archSky";
  return "archIsland";
}

/** The item's first photograph, or an engraved plate until one is uploaded. */
export function ItemVisual({
  item,
  sizes,
  index = 0,
  priority = false,
}: {
  item: ItemCard;
  sizes: string;
  index?: number;
  priority?: boolean;
}) {
  const image = item.images[index];
  if (image) {
    return (
      <Image
        src={imageUrl(image.path)}
        alt={image.alt}
        fill
        sizes={sizes}
        className="object-cover"
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
      />
    );
  }
  return (
    <div className="absolute inset-0 overflow-hidden bg-glass">
      {/* The drawing scales to fit the frame, whatever its shape. */}
      <div className="absolute inset-x-4 inset-y-6 mx-auto max-w-[200px] [&>svg]:h-full">
        <Art name={artFor(item)} />
      </div>
      <span className="absolute bottom-2 right-3 bg-paper/90 px-2 text-sm text-muted">Photo to follow</span>
    </div>
  );
}
