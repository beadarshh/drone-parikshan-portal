import { Suspense } from "react";
import DashboardFrame, { DashboardSkeleton } from "@/components/dashboard/DashboardFrame";

export default function OperatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardFrame role="operator">{children}</DashboardFrame>
    </Suspense>
  );
}
