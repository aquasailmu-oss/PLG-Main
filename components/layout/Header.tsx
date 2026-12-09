"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "../brand/Logo";

const NAV = [
  { href: "/activities", label: "Activities" },
  { href: "/stays", label: "Stays" },
  { href: "/transport", label: "Transport" },
  { href: "/offers", label: "Offers" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Header({ plannerHref }: { plannerHref: string }) {
  const pathname = usePathname();
  // The menu remembers which page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const external = plannerHref.startsWith("http");

  const links = NAV.map((item) => (
    <li key={item.href}>
      <Link
        href={item.href}
        onClick={() => setOpenOn(null)}
        aria-current={pathname.startsWith(item.href) ? "page" : undefined}
        className="t-label block py-3 hover:text-reef aria-[current=page]:underline aria-[current=page]:decoration-gold aria-[current=page]:underline-offset-8 lg:py-1"
      >
        {item.label}
      </Link>
    </li>
  ));

  return (
    <header
      className="sticky top-0 z-30 border-b border-rule bg-cream"
      onKeyDown={(e) => e.key === "Escape" && setOpenOn(null)}
    >
      <div className="wrap flex min-h-[76px] items-center justify-between gap-4">
        <Link href="/" aria-label="PrimaLuxGo home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex list-none gap-6 p-0">{links}</ul>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/activities" className="btn btn-primary hidden sm:inline-flex">
            Reserve now
          </Link>
          <button
            type="button"
            className="btn lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpenOn(open ? null : pathname)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <nav id="mobile-nav" aria-label="Main, mobile" hidden={!open} className="border-t border-rule lg:hidden">
        <ul className="wrap list-none py-3">
          {links}
          <li>
            <a
              href={plannerHref}
              className="btn btn-primary mt-2 w-full"
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              Speak to a Planner
            </a>
          </li>
        </ul>
      </nav>
      <div className="progress" aria-hidden="true" />
    </header>
  );
}
