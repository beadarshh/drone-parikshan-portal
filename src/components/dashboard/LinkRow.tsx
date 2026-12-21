"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

// A table row that opens its page when you click anywhere on it. Links, buttons and fields inside the row still do
// their own job.
export function LinkRow({ href, children, newTab = false }: { href: string; children: ReactNode; newTab?: boolean }) {
  const router = useRouter();
  return (
    <tr
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a, button, input, select, textarea, label, summary")) return;
        if (newTab) window.open(href, "_blank", "noopener,noreferrer");
        else router.push(href);
      }}
      className="cursor-pointer transition-colors hover:bg-surface-alt"
    >
      {children}
    </tr>
  );
}
