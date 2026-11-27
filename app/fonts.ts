import { Cormorant_Garamond, Cormorant_SC, Pinyon_Script } from "next/font/google";

// Only what the design uses, to keep the preload small. The "latin" subset covers
// English and French; other characters still load on demand.
export const script = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--font-pinyon", display: "swap" });

export const caps = Cormorant_SC({ subsets: ["latin"], weight: "600", variable: "--font-cormorant-sc", display: "swap" });

// One variable file covers every weight.
export const serif = Cormorant_Garamond({ subsets: ["latin"], variable: "--font-cormorant", display: "swap" });
