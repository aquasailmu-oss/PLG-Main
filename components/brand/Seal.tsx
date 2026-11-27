import { useId } from "react";

type Tone = "reef" | "gold";

/** Live-text version of the master seal (build plan 5.3). */
export function Seal({ size = 120, tone = "reef", title = "PrimaLuxGo seal" }: { size?: number; tone?: Tone; title?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ink = tone === "gold" ? "var(--gold)" : "var(--reef)";
  const text = tone === "gold" ? "var(--gold)" : "var(--abyss)";
  return (
    <svg width={size} height={size} viewBox="0 0 140 140" role="img" aria-label={title}>
      <defs>
        <path id={`ring-${id}`} d="M70 70 m-51 0 a51 51 0 1 1 102 0 a51 51 0 1 1 -102 0" />
      </defs>
      <circle cx="70" cy="70" r="66" fill="none" stroke={ink} strokeWidth="1.4" />
      <circle cx="70" cy="70" r="39" fill="none" stroke={ink} strokeWidth=".8" />
      <text style={{ fontFamily: "var(--caps)", fontWeight: 600, fontSize: 8.5, fill: text }}>
        <textPath href={`#ring-${id}`} textLength="316" lengthAdjust="spacing">
          PRIMALUXGO · PRIVATE MAURITIUS ·
        </textPath>
      </text>
      <text x="70" y="88" textAnchor="middle" style={{ fontFamily: "var(--script)", fontSize: 64, fill: ink }}>
        P
      </text>
      <path d="M50 98 q5 -7 10 0 t10 0 t10 0 t10 0" fill="none" stroke="var(--gold)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
