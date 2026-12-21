import { Suspense } from "react";
import { site } from "@/config/site";
import AccessibilityTools from "./AccessibilityTools";
import AuthButtons, { SignedOutButtons } from "./AuthButtons";

// The thin white bar at the very top: government line, accessibility tools, Login and Register.
export default function TopBar() {
  const hasDepartment = site.department.en || site.department.hi;
  return (
    <div className="border-b border-line bg-surface-raised text-[11px] text-ink">
      <div className="page-container flex items-center justify-between gap-x-4 gap-y-1 px-4 py-1">
        <div className="flex shrink-0 items-center space-x-4">
          <div className={`flex flex-col text-left ${hasDepartment ? "border-r border-line pr-3" : ""}`}>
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

        <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-5 gap-y-1 text-right">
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
