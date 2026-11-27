import { ART, type ArtName } from "@/lib/art-data";

/** One engraved plate. Decorative unless a label is given. */
export function Art({ name, label, className = "" }: { name: ArtName; label?: string; className?: string }) {
  const art = ART[name];
  return (
    <svg
      viewBox={art.viewBox}
      className={`art ${className}`}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      dangerouslySetInnerHTML={{ __html: art.body }}
    />
  );
}

export function Divider({ kind = "sun" }: { kind?: "sun" | "rays" }) {
  return (
    <div className="mx-auto max-w-[640px] px-4">
      <Art name={kind === "sun" ? "dividerSun" : "dividerRays"} />
    </div>
  );
}
