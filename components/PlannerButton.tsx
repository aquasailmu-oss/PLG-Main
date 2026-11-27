import Link from "next/link";
import { plannerLink } from "@/lib/env";

/** "Speak to a Planner": WhatsApp when a number is configured, otherwise the contact page. */
export function PlannerButton({ message, className = "btn" }: { message?: string; className?: string }) {
  const href = plannerLink(message);
  const external = href.startsWith("http");
  return (
    <Link href={href} className={className} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      Speak to a Planner
    </Link>
  );
}
