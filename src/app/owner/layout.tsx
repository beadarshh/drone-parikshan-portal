import { Suspense } from "react";
import DashboardFrame, { DashboardSkeleton } from "@/components/dashboard/DashboardFrame";

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardFrame role="owner">{children}</DashboardFrame>
    </Suspense>
  );
}
