import { Suspense } from "react";
import type { Metadata } from "next";
import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";
import SignedInRedirect from "@/components/auth/SignedInRedirect";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <AuthLayout title="Login" subtitle="Sign in to book testing sites, manage your testing sites or review the portal.">
      <Suspense fallback={null}>
        <SignedInRedirect />
      </Suspense>
      <LoginForm />
    </AuthLayout>
  );
}
