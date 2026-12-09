import type { CSSProperties } from "react";

export type FloatSymbol = "ship" | "rav" | "hib" | "cane" | "cloud" | "compass" | "bird";

const VIEWBOX: Record<FloatSymbol, string> = {
  ship: "-16 -30 32 40",
  rav: "-100 -100 200 200",
  hib: "-50 -50 100 100",
  cane: "-80 -160 160 170",
  cloud: "0 0 100 34",
  compass: "-60 -60 120 120",
  bird: "-100 -100 240 160",
};

export type FloatItem = {
  symbol: FloatSymbol;
  /** CSS position, e.g. { left: "5%", top: "16%" } */
  at: CSSProperties;
  width: number;
  /** drift seconds and travel, as in the mockup */
  dur?: number;
  dx?: number;
  dy?: number;
  r0?: number;
  r1?: number;
  /** parallax depth read by Motion */
  depth?: number;
  /** hidden below 900px, as in the mockup */
  desktopOnly?: boolean;
  /** cream line-work for use over photos or navy */
  reversed?: boolean;
};

/** Floating engraved illustrations that drift and shift with the cursor. Purely decorative. */
export function Floats({ items }: { items: FloatItem[] }) {
  return (
    <div className="floats" aria-hidden="true">
      {items.map((f, i) => {
        const drift = {
          "--dur": `${f.dur ?? 14}s`,
          ...(f.dx !== undefined && { "--dx": `${f.dx}px` }),
          ...(f.dy !== undefined && { "--dy": `${f.dy}px` }),
          ...(f.r0 !== undefined && { "--r0": `${f.r0}deg` }),
          ...(f.r1 !== undefined && { "--r1": `${f.r1}deg` }),
        } as CSSProperties;
        return (
          <div
            key={i}
            className={`fl${f.desktopOnly ? " dk" : ""}`}
            data-d={f.depth ?? 1}
            style={{ ...f.at, width: f.width }}
          >
            <div style={drift}>
              <svg viewBox={VIEWBOX[f.symbol]} className={f.reversed ? "rev" : undefined}>
                <use href={`#${f.symbol}`} />
              </svg>
            </div>
          </div>
        );
      })}
    </div>
  );
}
