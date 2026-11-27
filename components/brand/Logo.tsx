import { Seal } from "./Seal";

type Props = { variant?: "wordmark" | "lockup"; tone?: "reef" | "reversed" };

export function Logo({ variant = "wordmark", tone = "reef" }: Props) {
  const color = tone === "reversed" ? "var(--cream)" : "var(--reef)";
  const tag = tone === "reversed" ? "var(--gold)" : "var(--gold-ink)";
  const big = variant === "lockup";
  return (
    <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", lineHeight: 1 }}>
      {big && <Seal size={96} tone={tone === "reversed" ? "gold" : "reef"} />}
      <span style={{ fontFamily: "var(--script)", fontSize: big ? "3.2rem" : "2.1rem", color, lineHeight: 1.1 }}>PrimaLuxGo</span>
      <span
        style={{
          fontFamily: "var(--caps)",
          fontWeight: 600,
          fontSize: big ? ".8rem" : ".62rem",
          letterSpacing: ".34em",
          paddingLeft: ".34em",
          color: tag,
          marginTop: ".2em",
        }}
      >
        PRIVATE MAURITIUS
      </span>
    </span>
  );
}
