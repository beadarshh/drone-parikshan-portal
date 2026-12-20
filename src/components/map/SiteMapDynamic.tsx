"use client";

import dynamic from "next/dynamic";

// The map is browser-only (it needs WebGL), so it is loaded on the client.
const SiteMapDynamic = dynamic(() => import("./SiteMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[24rem] items-center justify-center rounded bg-surface-alt text-sm text-muted">Loading the map...</div>
  ),
});

export default SiteMapDynamic;
