import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/layout/PageHero";
import { PlannerButton } from "@/components/PlannerButton";
import { FAQ_GROUPS } from "@/lib/site-faq";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "How booking, deposits, payment and transport work at PrimaLuxGo.",
  alternates: { canonical: "/faq" },
};

/** Linked from the footer only. Answers live in lib/site-faq.ts. */
export default function Faq() {
  return (
    <>
      <PageHero kicker="Help" title="Frequently asked questions" />
      <div className="mx-auto max-w-[760px] px-4 pb-16">
        {FAQ_GROUPS.map((group) => (
          <section key={group.title} aria-labelledby={`faq-${group.id}`} className="mt-10">
            <h2 id={`faq-${group.id}`} className="t-h3">
              {group.title}
            </h2>
            <div className="mt-4 border-t border-rule">
              {group.faqs.map(([question, answer]) => (
                <details key={question} className="border-b border-rule py-3">
                  <summary className="font-semibold">{question}</summary>
                  <p className="mt-2">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        <div className="mt-12 grid justify-items-center gap-4 text-center">
          <p>
            Read the{" "}
            <Link className="link" href="/legal/terms">
              terms
            </Link>{" "}
            and the{" "}
            <Link className="link" href="/legal/cancellation">
              cancellation page
            </Link>
            , or ask us.
          </p>
          <PlannerButton />
        </div>
      </div>
    </>
  );
}
