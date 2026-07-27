import { cn } from "@/lib/utils";

/**
 * A figure without a comparison — for page-level totals where a delta would be
 * meaningless (lifetime volume, record counts).
 */
export function StatTile({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-lg border border-line bg-ink-850 p-4 md:p-5", className)}>
      <p className="eyebrow-muted">{label}</p>
      <p className="tnum mt-3 text-[1.375rem] leading-none font-medium text-fg md:text-[1.5rem]">
        {value}
      </p>
      {hint && <p className="mt-2 text-[0.75rem] text-fg-subtle">{hint}</p>}
    </div>
  );
}
