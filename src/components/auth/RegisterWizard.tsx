"use client";

import { FaCheck } from "react-icons/fa";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { register } from "@/app/auth/actions";
import { DEMO_OTP, GSTIN_PATTERN, MIN_PASSWORD_LENGTH, PAN_PATTERN } from "@/config/auth";
import { ErrorNote, Field, TextInput, primaryButton, secondaryButton } from "./fields";

const steps = ["Organisation", "Contact person", "Verification"] as const;

const roleOptions = [
  { value: "operator", title: "Operator", text: "I fly drones and want to book test sites and airspace." },
  { value: "owner", title: "Site owner", text: "I own a test site and want to list it for bookings." },
];

// Three steps: organisation, contact person, then the one-time code. Every field stays in the form so one
// submit sends everything.
export default function RegisterWizard() {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState("operator");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const stepIsValid = (n: number) => {
    const section = formRef.current?.querySelector<HTMLElement>(`[data-step="${n}"]`);
    if (!section) return true;
    for (const el of section.querySelectorAll<HTMLInputElement>("input, select, textarea")) {
      if (!el.checkValidity()) {
        el.reportValidity();
        return false;
      }
    }
    if (n === 2) {
      const f = formRef.current!;
      const p1 = (f.elements.namedItem("password") as HTMLInputElement).value;
      const p2 = (f.elements.namedItem("confirm") as HTMLInputElement).value;
      if (p1 !== p2) {
        setError("The two passwords do not match.");
        return false;
      }
    }
    return true;
  };

  const next = () => {
    setError("");
    if (stepIsValid(step)) setStep((s) => Math.min(3, s + 1));
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    if (!stepIsValid(1)) return setStep(1);
    if (!stepIsValid(2)) return setStep(2);
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await register({
        role: String(form.get("role") ?? ""),
        orgName: String(form.get("orgName") ?? ""),
        pan: String(form.get("pan") ?? ""),
        gstin: String(form.get("gstin") ?? ""),
        address: String(form.get("address") ?? ""),
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        mobile: String(form.get("mobile") ?? ""),
        password: String(form.get("password") ?? ""),
        otp: String(form.get("otp") ?? ""),
      });
      if (result && !result.ok) {
        setError(result.error);
        if (result.step) setStep(result.step);
      }
    });
  };

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate={false} className="space-y-6">
      <ol className="flex items-center justify-center gap-2 text-xs sm:gap-4 sm:text-sm" aria-label="Progress">
        {steps.map((label, i) => {
          const n = i + 1;
          const done = n < step;
          const current = n === step;
          return (
            <li key={label} className="flex items-center gap-2" aria-current={current ? "step" : undefined}>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                  current ? "bg-t23-blue text-white" : done ? "bg-green-600 text-white" : "bg-surface-alt text-muted"
                }`}
              >
                {done ? <FaCheck aria-hidden="true" /> : n}
              </span>
              <span className={current ? "font-semibold text-ink" : "text-muted"}>{label}</span>
              {n < steps.length && <span className="hidden h-px w-6 bg-line sm:block" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>

      {error && <ErrorNote>{error}</ErrorNote>}

      {/* Step 1: role and organisation */}
      <section data-step="1" hidden={step !== 1} className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">I am registering as</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {roleOptions.map((o) => (
              <label
                key={o.value}
                className={`cursor-pointer rounded border p-4 transition ${
                  role === o.value ? "border-t23-blue bg-t23-blue/5 ring-2 ring-t23-blue/30" : "border-line hover:border-t23-blue"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={o.value}
                  checked={role === o.value}
                  onChange={() => setRole(o.value)}
                  className="sr-only"
                />
                <span className="block text-sm font-bold text-ink">{o.title}</span>
                <span className="mt-1 block text-xs text-muted">{o.text}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Organisation name" htmlFor="orgName" required>
          <TextInput id="orgName" name="orgName" required minLength={2} autoComplete="organization" placeholder="M/s Aero India Pvt Ltd" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="PAN" htmlFor="pan" required hint="Ten characters, for example ABCDE1234F.">
            <TextInput id="pan" name="pan" required pattern={PAN_PATTERN} maxLength={10} className="uppercase" placeholder="ABCDE1234F" />
          </Field>
          <Field label="GSTIN" htmlFor="gstin" hint="Optional.">
            <TextInput id="gstin" name="gstin" pattern={GSTIN_PATTERN} maxLength={15} className="uppercase" placeholder="29ABCDE1234F1Z5" />
          </Field>
        </div>
        <Field label="Address" htmlFor="address">
          <TextInput id="address" name="address" autoComplete="street-address" placeholder="Town, state" />
        </Field>
        <Field label="Documents" htmlFor="documents" hint="Optional. Nothing is required now; you can add documents later.">
          <input id="documents" type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="block w-full text-sm text-muted file:mr-3 file:rounded file:border-0 file:bg-surface-alt file:px-3 file:py-2 file:text-sm file:font-semibold file:text-ink" />
        </Field>
      </section>

      {/* Step 2: contact person */}
      <section data-step="2" hidden={step !== 2} className="space-y-5">
        <Field label="Full name" htmlFor="name" required>
          <TextInput id="name" name="name" required minLength={2} autoComplete="name" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email address" htmlFor="email" required>
            <TextInput id="email" name="email" type="email" required autoComplete="email" />
          </Field>
          <Field label="Mobile number" htmlFor="mobile" required hint="10 digits.">
            <TextInput id="mobile" name="mobile" type="tel" required pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Password" htmlFor="password" required hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
            <TextInput id="password" name="password" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" />
          </Field>
          <Field label="Confirm password" htmlFor="confirm" required>
            <TextInput id="confirm" name="confirm" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" />
          </Field>
        </div>
      </section>

      {/* Step 3: one-time code */}
      <section data-step="3" hidden={step !== 3} className="space-y-5">
        <div className="rounded border border-line bg-surface-alt p-4 text-sm text-ink">
          <p>A six-digit code has been sent to your mobile number and email address. Enter it below to finish.</p>
          <p className="mt-2 text-muted">
            Use the code <strong className="text-ink">{DEMO_OTP}</strong>.
          </p>
        </div>
        <Field label="One-time code" htmlFor="otp" required>
          <TextInput id="otp" name="otp" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" placeholder="6-digit code" className="text-center text-lg tracking-[0.5em]" />
        </Field>
        <div className="flex items-center gap-3 text-sm">
          <button
            type="button"
            className="font-semibold text-link underline-offset-2 hover:underline"
            onClick={() => setNotice("A new code has been sent.")}
          >
            Resend code
          </button>
          <span role="status" className="text-muted">
            {notice}
          </span>
        </div>
      </section>

      <div className="flex items-center justify-between gap-3 pt-2">
        {step > 1 ? (
          <button type="button" className={secondaryButton} onClick={() => { setError(""); setStep((s) => s - 1); }} disabled={pending}>
            Back
          </button>
        ) : (
          <span />
        )}
        {step < 3 ? (
          <button key="next" type="button" className={primaryButton} onClick={next}>
            Next
          </button>
        ) : (
          <button key="submit" type="submit" className={primaryButton} disabled={pending}>
            {pending ? "Creating account..." : "Create account"}
          </button>
        )}
      </div>

      <p className="text-center text-sm text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-semibold">
          Login
        </Link>
      </p>
    </form>
  );
}
