import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A quiet, hairline-bordered stand-in for absent content. Never a bare
 * "No results" — say what happened and offer the way out.
 *
 * Safe in both server and client components (no hooks, no browser APIs), so
 * the caller supplies `action` as a node and owns any interactivity.
 */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "surface-quiet mx-auto max-w-xl px-6 py-14 text-center sm:px-10",
        className,
      )}
    >
      <p className="font-serif text-[1.375rem] leading-snug font-medium text-[#f4f5f8]">
        {title}
      </p>

      {description && (
        <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-fg-muted">
          {description}
        </p>
      )}

      {action && <div className="mt-8 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
