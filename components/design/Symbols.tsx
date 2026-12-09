import { SUN, SYMBOLS } from "@/lib/symbols";

/** Hidden sprite of engraved symbols (ship, ravenala, hibiscus, cane, cloud, compass, tropicbird). Decorative. */
export function Symbols() {
  return (
    <svg
      id="sprite"
      width="0"
      height="0"
      style={{ position: "absolute" }}
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: `<defs>${SYMBOLS}</defs>` }}
    />
  );
}

/** The sun that travels down the page from dawn to dusk. Positioned by Motion. */
export function Sun() {
  return (
    <div className="sunpath" aria-hidden="true">
      <div className="sun" id="sun" dangerouslySetInnerHTML={{ __html: SUN }} />
    </div>
  );
}
