"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Field, FieldError } from "@/components/ui/field";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { AuthDivider, AuthHeading } from "@/components/auth/AuthHeading";
import { useToast } from "@/components/ui/ToastProvider";

export function SignInForm() {
  const params = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const callbackUrl = params.get("callbackUrl") || "/";
  const registered = params.get("registered") === "1";
  const reset = params.get("reset") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  function validate() {
    const next: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Enter a valid email address";
    }
    if (!password) next.password = "Enter your password";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    setLoading(true);
    const result = await signIn("credentials", {
      email: email.trim().toLowerCase(),
      password,
      redirect: false,
    });
    setLoading(false);

    if (!result || result.error) {
      setFormError("That email and password don't match an account.");
      return;
    }

    toast("Signed in. Welcome back.", "success");
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div>
      <AuthHeading
        eyebrow="Welcome back"
        title="Sign in"
        description="Your orders, delivery details and ebook downloads live here."
      />

      {registered && (
        <p
          role="status"
          className="mb-6 rounded-md border border-ok/25 bg-ok/10 px-3.5 py-3 text-sm text-ok"
        >
          Account created. Sign in to continue.
        </p>
      )}
      {reset && (
        <p
          role="status"
          className="mb-6 rounded-md border border-ok/25 bg-ok/10 px-3.5 py-3 text-sm text-ok"
        >
          Password updated. Sign in with your new password.
        </p>
      )}

      <GoogleButton callbackUrl={callbackUrl} />
      <AuthDivider />

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Field>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            placeholder="you@example.com"
          />
          <FieldError id="email-error">{errors.email}</FieldError>
        </Field>

        <Field>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/auth/forgot-password"
              className="focus-brass rounded-sm text-[0.8125rem] text-brass-300 transition-colors hover:text-brass-200"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          <FieldError id="password-error">{errors.password}</FieldError>
        </Field>

        <div aria-live="polite">
          {formError && (
            <p className="rounded-md border border-bad/25 bg-bad/10 px-3.5 py-3 text-sm text-bad">
              {formError}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading && <Loader2 className="size-4 animate-spin" />}
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-7 text-sm text-fg-muted">
        New here?{" "}
        <Link
          href={`/auth/signup${callbackUrl !== "/" ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`}
          className="focus-brass rounded-sm text-brass-300 underline decoration-line-brass underline-offset-4 transition-colors hover:text-brass-200"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
