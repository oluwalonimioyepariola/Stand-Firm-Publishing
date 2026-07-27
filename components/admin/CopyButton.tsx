"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Copies a reference to the clipboard and says so for two seconds.
 *
 * `navigator.clipboard` is unavailable on insecure origins and can be blocked
 * by permissions policy, so a failure is reported rather than silently
 * swallowed — an admin who thinks they copied a Stripe id and did not will
 * paste the wrong thing into Stripe.
 */
export function CopyButton({
  value,
  label,
  className,
}: {
  value: string;
  /** What is being copied, for the accessible name: "Copy Stripe payment id". */
  label: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    if (timer.current) clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = setTimeout(() => setState("idle"), 2000);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={label}
        title={label}
        className={cn(
          "focus-brass inline-flex size-6 shrink-0 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-white/6 hover:text-fg",
          className,
        )}
      >
        {state === "copied" ? (
          <Check className="size-3.5 text-ok" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
      </button>

      <span aria-live="polite" className="sr-only">
        {state === "copied" ? "Copied." : state === "failed" ? "Could not copy." : ""}
      </span>
    </>
  );
}

/**
 * A Stripe identifier: monospaced so the character shapes are unambiguous,
 * truncated because they are long and only the tail is ever read aloud, and
 * copyable because they exist to be pasted into the Stripe dashboard.
 */
export function Reference({
  value,
  label,
  className,
}: {
  value: string | null;
  label: string;
  className?: string;
}) {
  if (!value) return <span className="text-fg-subtle">—</span>;

  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      <code
        title={value}
        className="min-w-0 truncate rounded-sm bg-white/[0.04] px-1.5 py-0.5 font-mono text-[0.75rem] text-fg-muted"
      >
        {value}
      </code>
      <CopyButton value={value} label={`${label} ${value}`} />
    </span>
  );
}
