/**
 * The picture the door zoom lands on: each scene continues the arch's frame at the end of the zoom
 * (Ocean: glass sky over a gold sun, the boat on the horizon at the centre, paper sea with waves;
 * Island: sand sky with the glass mountain centred). Decorative.
 */
const WAVES = "M0 0 q25 -9 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0";

const OCEAN = `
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

const ISLAND = `
<rect width="1200" height="400" fill="#EFE6D6"/>
<circle cx="960" cy="86" r="34" class="fg"/>
<g transform="translate(600 200) scale(3) translate(-89 -172)">
  <path class="fs" d="M14 226 L46 200 L62 164 L66 142 L112 142 L118 164 L140 200 L172 226Z"/>
  <path class="t" d="M70 148 V196 M80 148 V204 M90 148 V206 M100 148 V204 M110 150 V196 M60 170 V198 M120 172 V198"/>
</g>
<rect y="320" width="1200" height="80" fill="#FFFDF8"/>
<path class="r" d="M0 320 H1200"/>
<g class="t" style="stroke-width:1.2"><path d="${WAVES}" transform="translate(0 348)"/><path d="${WAVES}" transform="translate(0 378)"/></g>`;

export function CollectionScene({ slug }: { slug: string }) {
  const body = slug === "ocean" ? OCEAN : slug === "island" ? ISLAND : null;
  if (!body) return null;
  return (
    <div className="dz-scene" aria-hidden="true">
      <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  );
}
