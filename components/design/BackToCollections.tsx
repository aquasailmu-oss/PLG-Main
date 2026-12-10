"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { door } from "@/lib/door-zoom";

/** After a door, going back plays the zoom in reverse; otherwise this is an ordinary link home. */
export function BackToCollections({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <Link
      href="/#collections"
      className={className}
      onClick={(e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (door.key && history.length > 1) {
          e.preventDefault();
          door.reversePending = true;
          router.back();
        }
      }}
    >
      Back to collections
    </Link>
  );
}
