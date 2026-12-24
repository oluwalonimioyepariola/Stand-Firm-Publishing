import type { OrderStatus } from "@prisma/client";

import type { OrderWithDetail } from "@/lib/orders";
import { cn, formatDate } from "@/lib/utils";

/**
 * Placed → Processing → Delivered, built only from fields the schema actually
 * has: `createdAt`, `status`, `updatedAt` and `digitalSentAt`. There is no
 * per-transition audit trail, so a step only carries a date when we can name it
 * honestly — the rest say what they are waiting for instead of guessing.
 *
 * Cancelled orders never reach the third step, so they get their own block.
 * Hairline steps, no animation.
 */

type Step = {
  key: OrderStatus;
  label: string;
  /** Shown under the label: a date if we know one, otherwise what happens next. */
  detail: string;
  state: "done" | "current" | "todo";
};

const ORDER: OrderStatus[] = ["PENDING", "PROCESSING", "DELIVERED"];

function buildSteps(order: OrderWithDetail): Step[] {
  const reached = ORDER.indexOf(order.status);
  const digital = order.format === "DIGITAL";

  const detail: Record<OrderStatus, string> = {
    PENDING: `Placed ${formatDate(order.createdAt)}`,
    PROCESSING: digital
      ? "Preparing your file"
      : order.status === "PROCESSING"
        ? `Updated ${formatDate(order.updatedAt)}`
        : reached > 1
          ? "Packed and posted"
          : "We pack and post by hand",
    DELIVERED:
      order.status === "DELIVERED"
        ? `${digital ? "Emailed" : "Delivered"} ${formatDate(order.digitalSentAt ?? order.updatedAt)}`
        : digital
          ? "Your download link will arrive by email"
          : "Royal Mail 48 after dispatch",
    CANCELLED: "",
  };

  return ORDER.map((key, index) => ({
    key,
    label: key === "PENDING" ? "Placed" : key === "PROCESSING" ? "Processing" : digital ? "Emailed" : "Delivered",
    detail: detail[key],
    state: index < reached ? "done" : index === reached ? "current" : "todo",
  }));
}

export function OrderTimeline({
  order,
  className,
}: {
  order: OrderWithDetail;
  className?: string;
}) {
  if (order.status === "CANCELLED") {
    return (
      <div className={cn("surface-quiet p-5 sm:p-6", className)}>
        <h2 className="eyebrow-muted">Progress</h2>
        <div className="mt-4 flex gap-4">
          <span
            aria-hidden
            className="mt-1.5 size-2.5 shrink-0 rounded-full border border-bad/60 bg-bad/70"
          />
          <div>
            <p className="text-[0.9375rem] font-medium text-fg">
              Cancelled <span className="text-fg-subtle">·</span>{" "}
              <span className="font-normal text-fg-muted tnum">
                {formatDate(order.updatedAt)}
              </span>
            </p>
            <p className="mt-1 max-w-[46ch] text-sm leading-relaxed text-fg-muted">
              This order was cancelled and will not be dispatched. Any payment taken is
              refunded to the card used — it can take a few working days to appear.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const steps = buildSteps(order);

  return (
    <div className={cn("surface-quiet p-5 sm:p-6", className)}>
      <h2 className="eyebrow-muted">Progress</h2>

      <ol className="mt-5">
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          return (
            <li key={step.key} className="flex gap-4">
              <div className="flex flex-col items-center" aria-hidden>
                <span
                  className={cn(
                    "mt-1.5 size-2.5 shrink-0 rounded-full border",
                    step.state === "current" && "border-brass-400 bg-brass-400",
                    step.state === "done" && "border-fg-subtle bg-fg-subtle",
                    step.state === "todo" && "border-line-strong bg-transparent",
                  )}
                />
                {!last && <span className="my-1.5 w-px flex-1 bg-line" />}
              </div>

              <div className={cn("min-w-0", last ? "pb-0" : "pb-6")}>
                <p
                  className={cn(
                    "text-[0.9375rem] leading-snug",
                    step.state === "current" && "font-medium text-brass-300",
                    step.state === "done" && "text-fg",
                    step.state === "todo" && "text-fg-subtle",
                  )}
                >
                  {step.label}
                  {step.state === "current" && (
                    <span className="sr-only"> — current stage</span>
                  )}
                </p>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-fg-muted tnum">
                  {step.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
