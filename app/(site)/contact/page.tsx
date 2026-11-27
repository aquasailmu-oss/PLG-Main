import type { Metadata } from "next";
import { EnquiryForm } from "@/components/booking/EnquiryForm";
import { PageHero } from "@/components/layout/PageHero";
import { PlannerButton } from "@/components/PlannerButton";
import { plannerLink } from "@/lib/env";

export const metadata: Metadata = {
  title: "Contact",
  description: "Speak to a PrimaLuxGo planner.",
  alternates: { canonical: "/contact" },
};

export default function Contact() {
  const hasWhatsApp = plannerLink().startsWith("http");
  return (
    <>
      <PageHero kicker="Contact" title="Speak to a planner" intro="Tell us your dates and what you would like to do." />
      <div className="mx-auto grid max-w-[640px] gap-6 px-4 pb-16">
        {hasWhatsApp && <PlannerButton message="Hello, I would like to speak to a planner." className="btn btn-primary" />}
        <div className="plate">
          <EnquiryForm withDates />
        </div>
        <p className="t-small text-center">Telephone, email address, hours and languages: to be added.</p>
      </div>
    </>
  );
}
