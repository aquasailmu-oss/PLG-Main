import { Cormorant_Garamond, Cormorant_SC, Pinyon_Script } from "next/font/google";

export const script = Pinyon_Script({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--font-pinyon", display: "swap" });

export const caps = Cormorant_SC({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600"],
  variable: "--font-cormorant-sc",
  display: "swap",
});

export const serif = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
