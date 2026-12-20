import { Suspense } from "react";
import DashboardFrame, { DashboardSkeleton } from "@/components/dashboard/DashboardFrame";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardFrame role="admin">{children}</DashboardFrame>
    </Suspense>
  );
}
