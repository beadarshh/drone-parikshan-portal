import Image from "next/image";
import { site } from "@/config/site";

// The emblem at the left of the header. If none is configured, the portal's own mark (a quadcopter) is shown.
export default function Logo({ height = 80 }: { height?: number }) {
  if (site.emblemSrc) {
    return (
      <Image
        src={site.emblemSrc}
        alt="State Emblem of India"
        width={Math.round(height * 0.8)}
        height={height}
        unoptimized
        priority
        className="object-contain dark:invert"
        style={{ height, width: "auto" }}
      />
    );
  }
  return (
    <svg width={height} height={height} viewBox="0 0 64 64" role="img" aria-label={`${site.name} logo`}>
      <circle cx="32" cy="32" r="31" fill="#004b87" />
      <g stroke="#ffffff" strokeWidth="3" strokeLinecap="round">
        <path d="M20 20 44 44M44 20 20 44" />
      </g>
      <g fill="none" stroke="#f97316" strokeWidth="2.5">
        <circle cx="17" cy="17" r="7" />
        <circle cx="47" cy="17" r="7" />
        <circle cx="17" cy="47" r="7" />
        <circle cx="47" cy="47" r="7" />
      </g>
      <circle cx="32" cy="32" r="5" fill="#ffffff" />
    </svg>
  );
}
