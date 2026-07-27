"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Field, FieldError, FieldHint } from "@/components/ui/field";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { AuthHeading } from "@/components/auth/AuthHeading";

export function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token") || "";
  const email = params.get("email") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!token || !email) {
    return (
      <div>
        <AuthHeading
          eyebrow="Password reset"
          title="This link isn't valid"
          description="Reset links expire after an hour and can only be used once."
        />
        <Button asChild size="lg">
          <Link href="/auth/forgot-password">Request a new link</Link>
        </Button>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (password.length < 10) next.password = "Use at least 10 characters";
    if (confirm !== password) next.confirm = "Both passwords must match";
    setErrors(next);
    if (Object.keys(next).length) return;

    setFormError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, email, password }),
      });
      const data: { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || "We couldn't reset your password.");
        setLoading(false);
        return;
      }
      router.push("/auth/signin?reset=1");
    } catch {
      setFormError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div>
      <AuthHeading
        eyebrow="Password reset"
        title="Choose a new password"
        description={`Setting a new password for ${email}.`}
      />

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Field>
          <Label htmlFor="password">New password</Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
            aria-describedby="password-hint password-error"
          />
          <FieldHint id="password-hint">At least 10 characters.</FieldHint>
          <FieldError id="password-error">{errors.password}</FieldError>
        </Field>

        <Field>
          <Label htmlFor="confirm">Confirm new password</Label>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={!!errors.confirm}
            aria-describedby={errors.confirm ? "confirm-error" : undefined}
          />
          <FieldError id="confirm-error">{errors.confirm}</FieldError>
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
          {loading ? "Saving…" : "Save new password"}
        </Button>
      </form>
    </div>
  );
}
