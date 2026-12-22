"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, MailCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Field, FieldError } from "@/components/ui/field";
import { AuthHeading } from "@/components/auth/AuthHeading";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      setSent(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div>
        <div className="mb-6 flex size-11 items-center justify-center rounded-full border border-line bg-white/[0.03]">
          <MailCheck className="size-5 text-brass-400" />
        </div>
        <h1 className="font-serif text-[1.75rem] leading-tight font-medium text-[#f4f5f8]">
          Check your email
        </h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-fg-muted">
          If an account exists for <span className="text-fg">{email}</span>, we&apos;ve
          sent a link to reset the password. It expires in an hour.
        </p>
        <p className="mt-3 text-sm text-fg-subtle">
          Nothing arrives within a few minutes? Check the spam folder, or try again.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button variant="outline" asChild>
            <Link href="/auth/signin">Back to Sign In</Link>
          </Button>
          <Button variant="ghost" onClick={() => setSent(false)}>
            Use a Different Email
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AuthHeading
        eyebrow="Password reset"
        title="Forgot your password?"
        description="Give us the email on the account and we'll send a link to set a new password."
      />

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Field>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!error}
            aria-describedby={error ? "email-error" : undefined}
            placeholder="you@example.com"
          />
          <FieldError id="email-error">{error}</FieldError>
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading && <Loader2 className="size-4 animate-spin" />}
          {loading ? "Sending…" : "Send Reset Link"}
        </Button>
      </form>

      <p className="mt-7 text-sm text-fg-muted">
        Remember your password?{" "}
        <Link
          href="/auth/signin"
          className="focus-brass rounded-sm text-brass-300 underline decoration-line-brass underline-offset-4 hover:text-brass-200"
        >
          Sign In
        </Link>
      </p>
    </div>
  );
}
