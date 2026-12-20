import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
