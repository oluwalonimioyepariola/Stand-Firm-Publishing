"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Check, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Field, FieldError, FieldHint } from "@/components/ui/field";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { AuthDivider, AuthHeading } from "@/components/auth/AuthHeading";
import { passwordStrength } from "@/lib/password";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<"name" | "email" | "password", string>>;

export function SignUpForm() {
  const params = useSearchParams();
  const router = useRouter();
  const callbackUrl = params.get("callbackUrl") || "/";

  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const strength = passwordStrength(values.password);

  function set<K extends keyof typeof values>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate() {
    const next: Errors = {};
    if (values.name.trim().length < 2) next.name = "Enter your name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = "Enter a valid email address";
    }
    if (values.password.length < 10) next.password = "Use at least 10 characters";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim().toLowerCase(),
          password: values.password,
        }),
      });
      const data: { error?: string; field?: string } = await res
        .json()
        .catch(() => ({}));

      if (!res.ok) {
        if (data.field === "email") setErrors((prev) => ({ ...prev, email: data.error }));
        else setFormError(data.error || "We couldn't create your account.");
        setLoading(false);
        return;
      }

      // Straight in — no second trip through the sign-in form.
      const result = await signIn("credentials", {
        email: values.email.trim().toLowerCase(),
        password: values.password,
        redirect: false,
      });

      if (!result || result.error) {
        router.push("/auth/signin?registered=1");
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div>
      <AuthHeading
        eyebrow="Create an account"
        title="Set up your account"
        description="It takes a moment, and keeps your orders and ebook downloads together."
      />

      <GoogleButton callbackUrl={callbackUrl} label="Sign up with Google" />
      <AuthDivider />

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Field>
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            required
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
          />
          <FieldError id="name-error">{errors.name}</FieldError>
        </Field>

        <Field>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            placeholder="you@example.com"
          />
          <FieldError id="email-error">{errors.email}</FieldError>
        </Field>

        <Field>
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            required
            value={values.password}
            onChange={(e) => set("password", e.target.value)}
            aria-invalid={!!errors.password}
            aria-describedby="password-hint password-error"
          />
          {values.password && (
            <div className="flex items-center gap-2" aria-hidden="true">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((step) => (
                  <span
                    key={step}
                    className={cn(
                      "h-0.5 flex-1 rounded-full transition-colors",
                      strength.score >= step
                        ? strength.score >= 3
                          ? "bg-ok"
                          : "bg-warn"
                        : "bg-white/10",
                    )}
                  />
                ))}
              </div>
              <span className="w-12 text-right text-[0.6875rem] text-fg-subtle">
                {strength.label}
              </span>
            </div>
          )}
          <FieldHint id="password-hint">
            At least 10 characters. A short phrase beats a clever word.
          </FieldHint>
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
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
          {loading ? "Creating account…" : "Create account"}
        </Button>

        <p className="text-xs leading-relaxed text-fg-subtle">
          By creating an account you agree to our{" "}
          <Link href="/terms" className="text-fg-muted underline underline-offset-2 hover:text-fg">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-fg-muted underline underline-offset-2 hover:text-fg">
            privacy policy
          </Link>
          .
        </p>
      </form>

      <p className="mt-7 text-sm text-fg-muted">
        Already have an account?{" "}
        <Link
          href={`/auth/signin${callbackUrl !== "/" ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`}
          className="focus-brass rounded-sm text-brass-300 underline decoration-line-brass underline-offset-4 transition-colors hover:text-brass-200"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
