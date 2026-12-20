"use client";

import { FaBuilding, FaCheck, FaCheckCircle, FaUserShield } from "react-icons/fa";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { register } from "@/app/auth/actions";
import { GSTIN_PATTERN, MIN_PASSWORD_LENGTH, PAN_PATTERN } from "@/config/auth";
import { ErrorNote, Field, TextInput, inputClass, primaryButton, secondaryButton } from "./fields";

const steps = [
  { label: "Organisation", text: "PAN, GSTIN and address", icon: FaBuilding },
  { label: "Authorised person", text: "Name, contact and password", icon: FaUserShield },
  { label: "Verification", text: "One-time code", icon: FaCheckCircle },
] as const;

const roleOptions = [
  { value: "operator", title: "Drone operator", text: "I fly drones and want to book testing sites." },
  { value: "owner", title: "Testing site owner", text: "I own a testing site and want to list it for bookings. The administrator approves new owners." },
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
    <form ref={formRef} onSubmit={onSubmit} noValidate={false}>
      <ol className="flex flex-col border-b border-line bg-surface-alt md:flex-row" aria-label="Progress">
        {steps.map((st, i) => {
          const n = i + 1;
          const done = n < step;
          const current = n === step;
          const Icon = st.icon;
          return (
            <li
              key={st.label}
              aria-current={current ? "step" : undefined}
              className="flex items-start gap-4 border-b border-line p-6 last:border-b-0 md:w-1/3 md:border-b-0 md:border-r md:last:border-r-0"
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl ${
                  current ? "bg-t23-blue/10 text-t23-blue dark:text-link" : done ? "bg-green-100 text-green-700" : "bg-surface-raised text-muted"
                }`}
              >
                {done ? <FaCheck aria-hidden="true" /> : <Icon aria-hidden="true" />}
              </span>
              <span>
                <span className={`block font-semibold ${current || done ? "text-ink" : "text-muted"}`}>
                  {n}. {st.label}
                </span>
                <span className="mt-1 block text-xs text-muted">{st.text}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="space-y-8 p-8 md:p-12">
        {error && <ErrorNote>{error}</ErrorNote>}

        {/* Step 1: role and organisation */}
        <section data-step="1" hidden={step !== 1}>
          <h2 className="mb-6 text-xl font-semibold text-ink">Organisation details</h2>
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            <Field label="I am registering as" htmlFor="role" required hint={roleOptions.find((o) => o.value === role)?.text}>
              <select id="role" name="role" value={role} onChange={(e) => setRole(e.target.value)} className={inputClass}>
                {roleOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Organisation name" htmlFor="orgName" required>
              <TextInput id="orgName" name="orgName" required minLength={2} autoComplete="organization" placeholder="M/s Aero India Pvt Ltd" />
            </Field>
            <Field label="PAN" htmlFor="pan" required hint="Ten characters, for example ABCDE1234F.">
              <TextInput id="pan" name="pan" required pattern={PAN_PATTERN} maxLength={10} className="uppercase" placeholder="ABCDE1234F" />
            </Field>
            <Field label="GSTIN" htmlFor="gstin" hint="Optional.">
              <TextInput id="gstin" name="gstin" pattern={GSTIN_PATTERN} maxLength={15} className="uppercase" placeholder="29ABCDE1234F1Z5" />
            </Field>
            <Field label="Address" htmlFor="address">
              <TextInput id="address" name="address" autoComplete="street-address" placeholder="Town, state" />
            </Field>
            <Field label="Documents" htmlFor="documents" hint="Optional. PDF, JPG or PNG.">
              <input id="documents" type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="block w-full text-sm text-muted file:mr-3 file:rounded file:border-0 file:bg-surface-alt file:px-3 file:py-2 file:text-sm file:font-semibold file:text-ink" />
            </Field>
          </div>
        </section>

        {/* Step 2: contact person */}
        <section data-step="2" hidden={step !== 2}>
          <h2 className="mb-6 text-xl font-semibold text-ink">Authorised person</h2>
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            <Field label="Full name" htmlFor="name" required>
              <TextInput id="name" name="name" required minLength={2} autoComplete="name" />
            </Field>
            <Field label="Mobile number" htmlFor="mobile" required hint="10 digits.">
              <TextInput id="mobile" name="mobile" type="tel" required pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" />
            </Field>
            <div className="md:col-span-2">
              <Field label="Email address" htmlFor="email" required>
                <TextInput id="email" name="email" type="email" required autoComplete="email" />
              </Field>
            </div>
            <Field label="Password" htmlFor="password" required hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
              <TextInput id="password" name="password" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" />
            </Field>
            <Field label="Confirm password" htmlFor="confirm" required>
              <TextInput id="confirm" name="confirm" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" />
            </Field>
          </div>
        </section>

        {/* Step 3: one-time code */}
        <section data-step="3" hidden={step !== 3}>
          <h2 className="mb-6 text-xl font-semibold text-ink">Verification</h2>
          <div className="max-w-md space-y-5">
            <div className="rounded border border-line bg-surface-alt p-4 text-sm text-ink">
              <p>A six-digit code has been sent to your mobile number and email address. Enter it below to finish.</p>
            </div>
            <Field label="One-time code" htmlFor="otp" required>
              <TextInput id="otp" name="otp" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" placeholder="6-digit code" className="text-center text-lg tracking-[0.5em]" />
            </Field>
            <div className="flex items-center gap-3 text-sm">
              <button type="button" className="font-semibold text-link underline-offset-2 hover:underline" onClick={() => setNotice("A new code has been sent.")}>
                Resend code
              </button>
              <span role="status" className="text-muted">
                {notice}
              </span>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between gap-3 border-t border-line pt-6">
          {step > 1 ? (
            <button type="button" className={secondaryButton} onClick={() => { setError(""); setStep((s) => s - 1); }} disabled={pending}>
              Back
            </button>
          ) : (
            <p className="text-sm text-muted">
              Already registered?{" "}
              <Link href="/login" className="font-semibold">
                Login
              </Link>
            </p>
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
      </div>
    </form>
  );
}
