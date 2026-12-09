// The home-page hero photos. Files live in /public/hero (JPG fallback + WebP at 1280 and full width).
// `pos` is the CSS object-position that keeps the subject clear of the centred slogan.
export type HeroSlide = { base: string; width: number; height: number; pos: string; alt: string };

export const HERO_SLIDES: HeroSlide[] = [
  { base: "hero-01-catamaran-peaks", width: 2400, height: 1600, pos: "45% 55%", alt: "A private catamaran under full sail below Mauritius's mountain peaks" },
  { base: "hero-02-sail-green-peaks", width: 1920, height: 1280, pos: "50% 55%", alt: "A catamaran under full sail on blue water, with green peaks behind" },
  { base: "hero-03-catamaran-wake", width: 1920, height: 1280, pos: "60% 55%", alt: "A catamaran cutting a white wake under summer clouds" },
  { base: "hero-04-open-lagoon-aerial", width: 1920, height: 1021, pos: "50% 60%", alt: "Two sailing catamarans on open turquoise water toward the horizon" },
  { base: "hero-05-parasail", width: 2400, height: 1598, pos: "60% 45%", alt: "Guests parasailing over the lagoon beside a green hillside" },
  { base: "hero-06-catamaran-sparkle", width: 2400, height: 1277, pos: "55% 55%", alt: "A catamaran under sail on sparkling deep-blue water" },
  { base: "hero-07-sails-below-peak", width: 2400, height: 1500, pos: "55% 60%", alt: "Sails and a motor yacht resting below a mountain peak" },
  { base: "hero-08-street-food-fritters", width: 1600, height: 899, pos: "50% 50%", alt: "Golden fritters lifted from a street-food basket" },
  { base: "hero-09-street-food-dumplings", width: 1600, height: 900, pos: "50% 50%", alt: "A tray of Mauritian street-food dumplings" },
  { base: "hero-10-ice-cream-van", width: 1600, height: 901, pos: "55% 50%", alt: "A yellow ice-cream van parked under beach filao trees" },
  { base: "hero-11-coin-de-mire-boat", width: 1600, height: 900, pos: "40% 50%", alt: "A yellow boat on a still lagoon facing Coin de Mire island" },
  { base: "hero-12-pieter-both", width: 1600, height: 901, pos: "60% 40%", alt: "Pieter Both mountain rising above sugar-cane fields" },
  { base: "hero-13-trois-mamelles", width: 1600, height: 900, pos: "60% 50%", alt: "Aerial view of the Trois Mamelles peaks and the west coast" },
];

export const heroSrcSet = (s: HeroSlide) => `/hero/${s.base}-1280.webp 1280w, /hero/${s.base}.webp ${Math.min(s.width, 2400)}w`;
