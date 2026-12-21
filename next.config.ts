import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Let other devices on the same network open the dev server by this machine's IP (for example http://192.168.1.20:3000).
  // Without this, Next.js blocks their requests for dev-only assets and hot reload. These are the private address ranges.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*.*`)],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Only validate pages that ask for it. The dashboards show each person's own data behind a login, so there
    // is no shared shell to prerender for them; loading.tsx keeps the menu and top bar in place meanwhile.
    instantInsights: { validationLevel: "manual-warning" },
  },
  images: {
    // The State Emblem of India is loaded from Wikimedia Commons, as on the Drone Shakti Mission portal.
    remotePatterns: [{ protocol: "https", hostname: "upload.wikimedia.org" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
