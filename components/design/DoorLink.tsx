"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { isDoorOpen } from "@/lib/door-config";
import { SCENE_PHOTO } from "@/lib/collection-scenes";
import { enterDoor, nudgeSky } from "@/lib/door-zoom";

/**
 * A collection arch. It is a real link (works without JavaScript, and Ctrl/Cmd-click or middle-click
 * open it in a new tab). Only a plain primary click, Enter or Space plays the door zoom.
 * A coming-soon collection never navigates with script on: it nudges and says so.
 */
export function DoorLink({ href, slug, soon, describedBy, className, children }: {
  href: string;
  slug: string;
  soon: boolean;
  describedBy?: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const opens = !soon && isDoorOpen(slug);

  const run = (el: HTMLElement) => {
    if (soon) nudgeSky(el);
    else if (opens) void enterDoor(el, href, (h) => router.push(h));
  };
  const warm = () => {
    if (!opens) return;
    router.prefetch(href);
    const photo = SCENE_PHOTO[slug];
    if (photo) new Image().src = photo.src; // so the picture is ready when the door opens
  };

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!(soon || opens)) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    run(e.currentTarget);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLAnchorElement>) => {
    if (e.key === " " && (soon || opens)) {
      e.preventDefault(); // Space activates, and must not scroll the page
      run(e.currentTarget);
    }
  };

  return (
    <Link
      href={href}
      data-door={slug}
      className={className}
      aria-describedby={describedBy}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerEnter={warm}
      onFocus={warm}
    >
      {children}
    </Link>
  );
}
