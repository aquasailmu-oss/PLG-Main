// Scene markup for the collection pages and for the door zoom's reveal. Both draw the same picture.
const WAVES = "M0 0 q25 -9 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0";

export const OCEAN = `
<rect width="1200" height="400" fill="#CDE8E4"/>
<circle cx="600" cy="200" r="120" class="fg"/>
<path class="g" style="stroke-width:1.6" d="M600 56 V24 M486 96 L462 72 M714 96 L738 72 M440 170 H396 M760 170 H804"/>
<rect y="200" width="1200" height="200" fill="#FFFDF8"/>
<path class="r" d="M0 200 H1200"/>
<g class="t" style="stroke-width:1.2">
  <path d="${WAVES}" transform="translate(0 228)"/><path d="${WAVES}" transform="translate(0 262)"/>
  <path d="${WAVES}" transform="translate(0 300)"/><path d="${WAVES}" transform="translate(0 344)"/><path d="${WAVES}" transform="translate(0 388)"/>
</g>
<g transform="translate(600 200) scale(4) translate(-90 -150)">
  <path class="fp" d="M70 176 H112 L104 188 H78Z"/><path class="l" d="M90 176 V128"/>
  <path class="fp" d="M89 130 L89 174 L64 174Z"/><path class="fp" d="M93 140 L93 174 L112 174Z"/>
</g>`;

export const ISLAND = `
<rect width="1200" height="400" fill="#EFE6D6"/>
<circle cx="960" cy="86" r="34" class="fg"/>
<g transform="translate(600 200) scale(3) translate(-89 -172)">
  <path class="fs" d="M14 226 L46 200 L62 164 L66 142 L112 142 L118 164 L140 200 L172 226Z"/>
  <path class="t" d="M70 148 V196 M80 148 V204 M90 148 V206 M100 148 V204 M110 150 V196 M60 170 V198 M120 172 V198"/>
</g>
<rect y="320" width="1200" height="80" fill="#FFFDF8"/>
<path class="r" d="M0 320 H1200"/>
<g class="t" style="stroke-width:1.2"><path d="${WAVES}" transform="translate(0 348)"/><path d="${WAVES}" transform="translate(0 378)"/></g>`;

/** Collections whose scene is a photograph instead of a drawing. */
export type ScenePhoto = { src: string; small: string; pos: string };
export const SCENE_PHOTOS: Record<string, ScenePhoto[]> = {
  ocean: [{ src: "/collections/ocean-collection.webp", small: "/collections/ocean-collection-1200.webp", pos: "50% 55%" }],
  island: [
    { src: "/collections/island-1-pool.webp", small: "/collections/island-1-pool-1200.webp", pos: "50% 62%" },
    { src: "/collections/island-2-heliconia.webp", small: "/collections/island-2-heliconia-1200.webp", pos: "50% 33%" },
    { src: "/collections/island-3-hiker.webp", small: "/collections/island-3-hiker-1200.webp", pos: "25% 8%" },
  ],
};
/** The first photo of each collection: what the door zoom reveals. */
export const SCENE_PHOTO: Record<string, ScenePhoto> = Object.fromEntries(
  Object.entries(SCENE_PHOTOS).map(([slug, list]) => [slug, list[0]]),
);

export const sceneMarkup = (slug: string) => (slug === "ocean" ? OCEAN : slug === "island" ? ISLAND : null);
