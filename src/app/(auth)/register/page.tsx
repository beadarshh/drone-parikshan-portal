import { Suspense } from "react";
import type { Metadata } from "next";
import AuthLayout from "@/components/auth/AuthLayout";
import RegisterWizard from "@/components/auth/RegisterWizard";
import SignedInRedirect from "@/components/auth/SignedInRedirect";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Register your organisation to book testing sites, or to list your own."
      wide
    >
      <Suspense fallback={null}>
        <SignedInRedirect />
      </Suspense>
      <RegisterWizard />
    </AuthLayout>
  );
}
