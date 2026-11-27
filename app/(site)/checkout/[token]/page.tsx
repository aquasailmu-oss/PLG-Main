import type { Metadata } from "next";
import { PaymentPage } from "@/components/payment/PaymentPage";

export const metadata: Metadata = { title: "Secure payment", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Page({ params }: PageProps<"/checkout/[token]">) {
  return <PaymentPage token={(await params).token} />;
}
