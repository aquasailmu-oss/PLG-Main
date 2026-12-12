import type { NextConfig } from "next";

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabase = supabaseUrl ? new URL(supabaseUrl) : null;
const isLocalSupabase = supabase ? ["127.0.0.1", "localhost"].includes(supabase.hostname) : false;

// Thumbnails come through our image optimiser, so the browser makes no
// request to YouTube before the guest presses play.
const remotePatterns: RemotePattern[] = [{ protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" }];
if (supabase) {
  remotePatterns.push({
    protocol: supabase.protocol === "http:" ? "http" : "https",
    hostname: supabase.hostname,
    port: supabase.port,
    pathname: "/storage/v1/object/public/**",
  });
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy",
    value: [
      "frame-src 'self' https://www.youtube-nocookie.com https://*.paypal.com",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  },
];

// Pages whose URL holds a private token: never send the path onwards, never cache.
// "strict-origin" (not "no-referrer") because the PayPal SDK expects an origin.
const privateHeaders = [
  { key: "Referrer-Policy", value: "strict-origin" },
  { key: "Cache-Control", value: "no-store" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns,
    // Only for local development against `supabase start`.
    dangerouslyAllowLocalIP: isLocalSupabase,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...["/checkout/:path*", "/pay/:path*", "/booking/:path*", "/admin/:path*"].map((source) => ({
        source,
        headers: privateHeaders,
      })),
    ];
  },
  async redirects() {
    // URLs from the build plan, pointed at their MVP pages.
    return [
      // Removed pages. Services is gone; the airport transfer moved to Transport.
      { source: "/services/airport-transfers", destination: "/transport", permanent: true },
      { source: "/services", destination: "/", permanent: true },
      { source: "/services/:slug", destination: "/", permanent: true },
      { source: "/stays/:slug", destination: "/stays", permanent: true },
      { source: "/transport/:slug", destination: "/transport", permanent: true },
      { source: "/experiences", destination: "/activities", permanent: false },
      // Withdrawn activities (see lib/withdrawn.ts).
      { source: "/activities/guided-city-tour-port-louis", destination: "/activities?category=island", permanent: false },
      { source: "/activities/alexander-waterfall", destination: "/activities?category=island", permanent: false },
      // Sky was withdrawn: its old addresses go home.
      { source: "/sky/:path*", destination: "/", permanent: false },
      { source: "/activities", has: [{ type: "query", key: "category", value: "sky" }], destination: "/", permanent: false },
      { source: "/:collection(ocean|island)", destination: "/activities?category=:collection", permanent: false },
      { source: "/:collection(ocean|island)/:slug", destination: "/activities/:slug", permanent: false },
      { source: "/moments/:occasion", destination: "/activities?moment=:occasion", permanent: false },
    ];
  },
};

export default nextConfig;
