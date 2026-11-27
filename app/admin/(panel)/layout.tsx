import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { paymentProvider } from "@/lib/payments";
import { signOut } from "../session-actions";

const NAV = [
  ["/admin", "Overview"],
  ["/admin/bookings", "Bookings"],
  ["/admin/items", "Items"],
  ["/admin/offers", "Offers"],
  ["/admin/add-ons", "Add-ons"],
  ["/admin/enquiries", "Enquiries"],
] as const;

export default async function Panel({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const provider = paymentProvider();
  return (
    <>
      <header className="on-navy bg-abyss text-cream">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3">
          <nav aria-label="Admin">
            <ul className="flex list-none flex-wrap gap-4 p-0">
              {NAV.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="t-label inline-block py-2 hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <form action={signOut} className="flex flex-wrap items-center gap-3">
            <span className="text-base">{admin.email}</span>
            <Link href="/" className="link text-base">
              View site
            </Link>
            <button type="submit" className="btn">
              Sign out
            </button>
          </form>
        </div>
      </header>
      {!provider.live && (
        <p className="bg-sand px-4 py-2 text-center text-base">
          Payments are in <strong>{provider.name === "mock" ? "mock test mode" : "PayPal sandbox"}</strong>: no real money moves.
        </p>
      )}
      <main className="wrap py-8">{children}</main>
    </>
  );
}
