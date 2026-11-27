import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/layout/PageHero";
import { PlannerButton } from "@/components/PlannerButton";

export const metadata: Metadata = { title: "Request received", robots: { index: false } };

export default async function Requested({ searchParams }: PageProps<"/booking/requested">) {
  const raw = (await searchParams).ref;
  const reference = typeof raw === "string" && /^PLG-[A-Z0-9]{8}$/.test(raw) ? raw : null;
  return (
    <>
      <PageHero kicker="Request received" title="A planner will reply." />
      <div className="mx-auto grid max-w-[640px] gap-4 px-4 pb-16 text-center">
        {reference && (
          <p>
            Your reference is <strong className="nums">{reference}</strong>.
          </p>
        )}
        <p>
          Nothing has been charged. We will check availability and the final price, then email you a secure payment link.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <PlannerButton
            message={reference ? `Hello, my request reference is ${reference}.` : undefined}
            className="btn btn-primary"
          />
          <Link href="/activities" className="btn">
            Browse more
          </Link>
        </div>
      </div>
    </>
  );
}
