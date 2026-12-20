"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { login } from "@/app/auth/actions";
import { ErrorNote, Field, TextInput, primaryButton } from "./fields";

export default function LoginForm() {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const next = new URLSearchParams(window.location.search).get("next") ?? undefined;
    setError("");
    startTransition(async () => {
      const result = await login({
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
        next,
      });
      if (result && !result.ok) setError(result.error);
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error && <ErrorNote>{error}</ErrorNote>}
      <Field label="Email address" htmlFor="email" required>
        <TextInput id="email" name="email" type="email" autoComplete="email" required placeholder="name@organisation.in" />
      </Field>
      <Field label="Password" htmlFor="password" required>
        <TextInput id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <button type="submit" className={`${primaryButton} w-full`} disabled={pending}>
        {pending ? "Signing in..." : "Login"}
      </button>
      <p className="text-center text-sm text-muted">
        New to the portal?{" "}
        <Link href="/register" className="font-semibold">
          Register your organisation
        </Link>
      </p>
    </form>
  );
}
