import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, CheckCircle2, Minus } from "lucide-react";

import { formatCount, formatDelta, windowLabel, type Kpi } from "@/components/admin/metrics";
import { cn, formatPrice } from "@/lib/utils";

function formatValue(kpi: Kpi): string {
  return kpi.format === "currency" ? formatPrice(kpi.value) : formatCount(kpi.value);
}

/**
 * One figure, the window it covers, its period-over-period movement, and the
 * period it is compared against. Hairline border, no coloured panel, no icon
 * circle — the number is the only thing with any weight.
 *
 * The delta is `ok` when the movement is good news and `bad` when it is not.
 * Brass is never used for either, so the direction is never ambiguous.
 */
export function KpiCard({
  kpi,
  window,
  comparison,
  className,
}: {
  kpi: Kpi;
  /** Window length in days — named on the card so the figure means something. */
  window: number;
  comparison: string;
  className?: string;
}) {
  const { delta, goodDirection } = kpi;
  const rising = delta !== null && delta > 0;
  const falling = delta !== null && delta < 0;
  const good = goodDirection === "up" ? rising : falling;
  const bad = goodDirection === "up" ? falling : rising;

  const Icon = rising ? ArrowUpRight : falling ? ArrowDownRight : Minus;

  return (
    <div className={cn("rounded-lg border border-line bg-ink-850 p-4 md:p-5", className)}>
      <p className="eyebrow-muted">{kpi.label}</p>
      <p className="mt-1 text-[0.6875rem] text-fg-subtle">{windowLabel(window)}</p>

      <p className="tnum mt-3 text-[1.5rem] leading-none font-medium text-fg md:text-[1.75rem]">
        {formatValue(kpi)}
      </p>

      <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {delta === null ? (
          <span className="text-[0.75rem] text-fg-subtle">No prior activity</span>
        ) : (
          <span
            className={cn(
              "tnum inline-flex items-center gap-1 text-[0.75rem] font-medium",
              good && "text-ok",
              bad && "text-bad",
              !good && !bad && "text-fg-subtle",
            )}
          >
            <Icon className="size-3" aria-hidden="true" />
            {formatDelta(delta)}
          </span>
        )}
        <span className="text-[0.75rem] text-fg-subtle">{comparison}</span>
      </div>
    </div>
  );
}

/**
 * The odd one out in the KPI row: a count of open work rather than a trend, so
 * it carries no delta. It links straight to the queues it is counting.
 *
 * The two halves are deliberately scoped differently and the card says so: a
 * pending order is actionable however old it is, whereas a payment that failed
 * before the window is history rather than a task.
 */
export function NeedsAttentionCard({
  pendingOrders,
  failedPayments,
  windowDays,
  className,
}: {
  pendingOrders: number;
  failedPayments: number;
  windowDays: number;
  className?: string;
}) {
  const total = pendingOrders + failedPayments;
  const clear = total === 0;

  return (
    <div className={cn("rounded-lg border border-line bg-ink-850 p-4 md:p-5", className)}>
      <p className="eyebrow-muted">Needs attention</p>
      <p className="mt-1 text-[0.6875rem] text-fg-subtle">Open work</p>

      <p
        className={cn(
          "tnum mt-3 flex items-center gap-2 text-[1.5rem] leading-none font-medium md:text-[1.75rem]",
          clear ? "text-fg" : "text-warn",
        )}
      >
        {clear && <CheckCircle2 className="size-5 text-ok" aria-hidden="true" />}
        {formatCount(total)}
      </p>

      <p className="mt-2.5 text-[0.75rem] leading-relaxed text-fg-subtle">
        {clear ? (
          "Nothing pending, nothing failed."
        ) : (
          <>
            <Link
              href="/admin/orders"
              className="focus-brass rounded-sm text-brass-300 transition-colors hover:text-brass-200"
            >
              <span className="tnum">{formatCount(pendingOrders)}</span> pending{" "}
              {pendingOrders === 1 ? "order" : "orders"}
            </Link>{" "}
            (any age) ·{" "}
            <Link
              href="/admin/payments"
              className="focus-brass rounded-sm text-brass-300 transition-colors hover:text-brass-200"
            >
              <span className="tnum">{formatCount(failedPayments)}</span> failed{" "}
              {failedPayments === 1 ? "payment" : "payments"}
            </Link>{" "}
            in {windowDays} days
          </>
        )}
      </p>
    </div>
  );
}
