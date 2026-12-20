import PublicFrame from "@/components/shell/PublicFrame";

// The website: top bar, header and blue menu bar above every public page.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <PublicFrame>{children}</PublicFrame>;
}
