import Link from "next/link";
import { Logo } from "../brand/Logo";
import { PlannerButton } from "../PlannerButton";

const COLUMNS = [
  {
    title: "Collections",
    links: [
      ["Ocean", "/activities?category=ocean"],
      ["Island", "/activities?category=island"],
      ["Sky", "/activities?category=sky"],
      ["All activities", "/activities"],
    ],
  },
  {
    title: "Arrange",
    links: [
      ["Services", "/services"],
      ["Stays", "/stays"],
      ["Transport", "/transport"],
      ["Offers", "/offers"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About", "/about"],
      ["Contact", "/contact"],
      ["Terms", "/legal/terms"],
      ["Privacy", "/legal/privacy"],
      ["Cancellation", "/legal/cancellation"],
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="on-navy bg-abyss text-cream">
      <div className="wrap section-tight grid gap-10 lg:grid-cols-[1.4fr_2fr]">
        <div className="text-center">
          <Logo variant="lockup" tone="reversed" />
          <p className="mt-3 font-script text-2xl">Dawn to Dusk, Privately Yours.</p>
          <div className="mt-5">
            <PlannerButton />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="t-kicker">{column.title}</h2>
              <ul className="mt-3 list-none space-y-1 p-0">
                {column.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="inline-block py-1 hover:underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="wrap pb-8">
        <hr className="gold-rule" />
        <p className="mt-4 text-center text-base">PrimaLuxGo Co ltd · Tourism licence number: to be added</p>
      </div>
    </footer>
  );
}
