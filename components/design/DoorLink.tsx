"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { isDoorOpen } from "@/lib/door-config";
import { SCENE_PHOTO } from "@/lib/collection-scenes";
import { enterDoor } from "@/lib/door-zoom";

/**
 * A collection arch. It is a real link (works without JavaScript, and Ctrl/Cmd-click or middle-click
 * open it in a new tab). Only a plain primary click, Enter or Space plays the door zoom.
 */
export function DoorLink({ href, slug, className, children }: {
  href: string;
  slug: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const opens = isDoorOpen(slug);

  const run = (el: HTMLElement) => {
    if (opens) void enterDoor(el, href, (h) => router.push(h));
  };
  const warm = () => {
    if (!opens) return;
    router.prefetch(href);
    const photo = SCENE_PHOTO[slug];
    if (photo) new Image().src = photo.src; // so the picture is ready when the door opens
  };

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!opens) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    run(e.currentTarget);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLAnchorElement>) => {
    if (e.key === " " && opens) {
      e.preventDefault(); // Space activates, and must not scroll the page
      run(e.currentTarget);
    }
  };

  return (
    <Link
      href={href}
      data-door={slug}
      className={className}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerEnter={warm}
      onFocus={warm}
    >
      {children}
    </Link>
  );
}
