"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

/**
 * A native checkbox wearing a switch. Native so it stays keyboard- and
 * screen-reader-correct; the track is a hairline pill that fills with brass
 * when on — no glow, no bounce.
 */
export function ToggleField({
  label,
  hint,
  checked,
  onChange,
  disabled,
  className,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();

  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />

      <label
        htmlFor={id}
        aria-hidden="true"
        className={cn(
          "mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors duration-150",
          "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brass-400",
          checked ? "border-line-brass bg-brass-400/25" : "border-line-strong bg-white/[0.04]",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        <span
          className={cn(
            "size-3.5 rounded-full transition-transform duration-150 ease-out",
            checked ? "translate-x-4 bg-brass-400" : "translate-x-0 bg-fg-subtle",
          )}
        />
      </label>

      <div className="min-w-0">
        <label
          htmlFor={id}
          className={cn(
            "cursor-pointer text-[0.875rem] text-fg select-none",
            disabled && "cursor-not-allowed opacity-50",
          )}
        >
          {label}
        </label>
        {hint && <p className="mt-0.5 text-[0.75rem] text-fg-subtle">{hint}</p>}
      </div>
    </div>
  );
}
