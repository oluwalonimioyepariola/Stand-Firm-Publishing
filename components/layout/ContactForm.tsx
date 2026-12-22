"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldHint } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/ToastProvider";

export const CONTACT_SUBJECTS = [
  "General enquiry",
  "Media & interviews",
  "Bulk & wholesale orders",
  "Speaking & events",
  "Order or delivery help",
  "Corrections & permissions",
] as const;

type FormValues = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;

const EMPTY: FormValues = { name: "", email: "", subject: "", message: "" };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_MESSAGE = 20;

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = "Please tell us your name.";
  }
  if (!EMAIL_RE.test(values.email.trim())) {
    errors.email = "Enter a valid email address so we can reply.";
  }
  if (!values.subject) {
    errors.subject = "Choose the subject that fits best.";
  }
  if (values.message.trim().length < MIN_MESSAGE) {
    errors.message = `Please write at least ${MIN_MESSAGE} characters.`;
  }

  return errors;
}

export function ContactForm() {
  const { toast } = useToast();
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  function update<K extends keyof FormValues>(key: K, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast("Please check the highlighted fields.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          subject: values.subject,
          message: values.message.trim(),
        }),
      });

      const data: { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Your message could not be sent.");

      setSent(true);
      setValues(EMPTY);
      toast("Message sent. We'll be in touch.", "success");
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Your message could not be sent.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="surface-quiet p-6 md:p-8">
        <p className="flex items-center gap-2 text-[0.8125rem] font-medium text-ok">
          <Check className="size-4" />
          Message sent
        </p>
        <h2 className="display-3 mt-4">Thank you — it&apos;s with us.</h2>
        <p className="mt-3 max-w-[52ch] text-[0.9375rem] leading-relaxed text-fg-muted">
          We read everything that comes in and reply to most messages within two
          working days. If your enquiry is about an order, keep your order number to
          hand.
        </p>
        <Button
          variant="outline"
          className="mt-7"
          onClick={() => {
            setSent(false);
            setErrors({});
          }}
        >
          Send Another Message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field>
          <Label htmlFor="contact-name">Your name</Label>
          <Input
            id="contact-name"
            name="name"
            autoComplete="name"
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            placeholder="Grace Adeyemi"
          />
          <FieldError id="contact-name-error">{errors.name}</FieldError>
        </Field>

        <Field>
          <Label htmlFor="contact-email">Email address</Label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            placeholder="you@example.com"
          />
          <FieldError id="contact-email-error">{errors.email}</FieldError>
        </Field>
      </div>

      <Field>
        <Label htmlFor="contact-subject">Subject</Label>
        <Select
          id="contact-subject"
          name="subject"
          value={values.subject}
          onChange={(e) => update("subject", e.target.value)}
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={errors.subject ? "contact-subject-error" : undefined}
        >
          <option value="">Select a subject…</option>
          {CONTACT_SUBJECTS.map((subject) => (
            <option key={subject} value={subject}>
              {subject}
            </option>
          ))}
        </Select>
        <FieldError id="contact-subject-error">{errors.subject}</FieldError>
      </Field>

      <Field>
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message"
          name="message"
          rows={7}
          value={values.message}
          onChange={(e) => update("message", e.target.value)}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={
            errors.message ? "contact-message-error" : "contact-message-hint"
          }
          placeholder="Tell us what you need. If it concerns an order, include the order number."
        />
        {errors.message ? (
          <FieldError id="contact-message-error">{errors.message}</FieldError>
        ) : (
          <FieldHint id="contact-message-hint">
            <span className="tnum">{values.message.trim().length}</span> characters —
            at least <span className="tnum">{MIN_MESSAGE}</span>.
          </FieldHint>
        )}
      </Field>

      <div className="flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[44ch] text-xs leading-relaxed text-fg-subtle">
          We use your details only to answer you. See our{" "}
          <Link
            href="/privacy"
            className="focus-brass rounded-sm text-fg-muted underline underline-offset-4 hover:text-fg"
          >
            privacy notice
          </Link>
          .
        </p>
        <Button type="submit" size="lg" disabled={submitting} className="sm:shrink-0">
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Sending…
            </>
          ) : (
            <>
              Send Message
              <Send className="size-4" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
