import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/env";
import { caps, script, serif } from "./fonts";
import "./globals.css";
import "./design.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "PrimaLuxGo · Private Mauritius", template: "%s · PrimaLuxGo" },
  description: "Private, unhurried days in Mauritius: ocean and island experiences and transport.",
  openGraph: { siteName: "PrimaLuxGo", type: "website" },
};

export const viewport: Viewport = { themeColor: "#f7f1e6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${script.variable} ${caps.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
