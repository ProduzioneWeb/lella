import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  webpack(config) { if (process.env.LELLA_BUILD_NO_CACHE === '1') config.cache = false; return config; },
  distDir: process.env.LELLA_BUILD_DIRECTORY || ".next",
  // Bundled read-only procedure data is read at runtime by the chat route.
  outputFileTracingIncludes: { "/api/chat": ["./data/procedures/*.json"], "/api/cron/routines": ["./data/procedures/*.json"], "/api/watch/chat": ["./data/procedures/*.json"], "/api/internal/worker": ["./data/procedures/*.json"] },
  async headers() {
    return [
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=(self)",
          },
        ],
      },
    ];
  },
};
export default config;
