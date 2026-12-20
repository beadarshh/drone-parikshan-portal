import { Suspense } from "react";
import { site } from "@/config/site";
import AccessibilityTools from "./AccessibilityTools";
import AuthButtons, { SignedOutButtons } from "./AuthButtons";

// The thin white bar at the very top: government line, accessibility tools, Login and Register.
export default function TopBar() {
  const hasDepartment = site.department.en || site.department.hi;
  return (
    <div className="border-b border-line bg-surface-raised text-[11px] text-ink">
      <div className="container mx-auto flex flex-col items-center justify-between gap-2 px-4 py-1 md:flex-row">
        <div className="flex items-center space-x-4">
          <div className={`flex flex-col pr-3 text-right ${hasDepartment ? "border-r border-line" : ""}`}>
            <span lang="hi" className="font-bold">
              भारत सरकार
            </span>
            <span>GOVERNMENT OF INDIA</span>
          </div>
          {hasDepartment && (
            <div className="flex flex-col">
              <span lang="hi" className="font-bold">
                {site.department.hi}
              </span>
              <span className="uppercase">{site.department.en}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
          <a href="#main-content" className="font-semibold uppercase text-ink hover:text-link">
            Skip to main content
          </a>
          <AccessibilityTools />
          <div className="hidden items-center gap-2 border-l border-line pl-4 md:flex">
            <Suspense fallback={<SignedOutButtons />}>
              <AuthButtons />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
