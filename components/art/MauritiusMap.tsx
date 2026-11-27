import { MAURITIUS_PATH } from "@/lib/mauritius-path";

// Atlas coordinates (build plan 6.3); east and central are our own approximations.
export const AREAS: Record<string, { label: string; x: number; y: number; side: "left" | "right" }> = {
  north: { label: "North", x: 357.5, y: 76.2, side: "right" },
  "north-west": { label: "North-west", x: 298.7, y: 153.5, side: "left" },
  west: { label: "West", x: 224, y: 240.8, side: "left" },
  "south-west": { label: "South-west", x: 253.4, y: 312.2, side: "right" },
  "le-morne": { label: "Le Morne", x: 190.4, y: 352.1, side: "left" },
  "south-east": { label: "South-east", x: 415, y: 337.4, side: "right" },
  east: { label: "East", x: 450, y: 230, side: "left" },
  central: { label: "Central", x: 330, y: 250, side: "right" },
};

export function MauritiusMap({ area }: { area?: string | null }) {
  const spot = area ? AREAS[area] : undefined;
  return (
    <svg
      viewBox="90 30 470 400"
      className="art"
      role="img"
      aria-label={spot ? `Chart of Mauritius marking the ${spot.label} area` : "Chart of Mauritius"}
    >
      <g transform="translate(330 232) scale(1.07) translate(-330 -232)">
        <path d={MAURITIUS_PATH} className="t" style={{ opacity: 0.4 }} />
      </g>
      <path d={MAURITIUS_PATH} className="fs" style={{ strokeWidth: 1.8 }} />
      <path
        className="l"
        d="M288.4 224.8 l7 -11 l7 11 M315.6 203.8 l7 -11 l7 11 M340.8 245.8 l7 -11 l7 11 M303 277.3 l7 -11 l7 11 M353.4 300.4 l7 -11 l7 11 M275.8 187 l7 -11 l7 11"
      />
      {spot && (
        <g>
          <circle cx={spot.x} cy={spot.y} r="13" className="g" />
          <circle cx={spot.x} cy={spot.y} r="6" className="fg" />
          <text
            x={spot.side === "right" ? spot.x + 20 : spot.x - 20}
            y={spot.y + 5}
            textAnchor={spot.side === "right" ? "start" : "end"}
            className="sc"
            style={{ fontSize: 15 }}
          >
            {spot.label.toUpperCase()}
          </text>
        </g>
      )}
    </svg>
  );
}
