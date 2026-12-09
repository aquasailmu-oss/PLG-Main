// Environment access in one place. NEXT_PUBLIC_* values must be referenced
// literally so that Next.js can inline them into browser bundles.

export function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

/**
 * The public address: NEXT_PUBLIC_SITE_URL if set, otherwise Vercel's own address
 * (a preview's URL on previews, the production domain on production).
 */
export const siteUrl = () => {
  const vercel =
    process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "";
  return (process.env.NEXT_PUBLIC_SITE_URL || vercel || "http://localhost:3000").replace(/\/+$/, "");
};

export const supabaseUrl = () => required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);

export const supabaseAnonKey = () =>
  required("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** wa.me link with a prefilled message, or the contact page when no number is set. */
export function plannerLink(message?: string): string {
  const number = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  if (!number) return "/contact";
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
