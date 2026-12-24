import Link from "next/link";
import { BookOpen, Package } from "lucide-react";

import { BookCover } from "@/components/books/BookCover";
import { cn, formatPrice } from "@/lib/utils";
import {
  type DeliveryLine,
  type SummaryLine,
  deliveryValueLabel,
  formatLabel,
  lineTotal,
  linesItemCount,
  linesSubtotal,
} from "./lines";

export function FormatTag({ format }: { format: SummaryLine["format"] }) {
  const Icon = format === "DIGITAL" ? BookOpen : Package;
  return (
    <span className="mt-1 flex items-center gap-1.5 text-[0.6875rem] tracking-[0.1em] text-fg-subtle uppercase">
      <Icon className="size-3 shrink-0" aria-hidden />
      {formatLabel(format)}
    </span>
  );
}

export function OrderLines({
  lines,
  className,
  coverWidth = "w-11",
}: {
  lines: SummaryLine[];
  className?: string;
  coverWidth?: string;
}) {
  return (
    <ul className={cn("divide-y divide-line", className)}>
      {lines.map((line) => (
        <li key={line.key} className="flex gap-3.5 py-4 first:pt-0 last:pb-0 sm:gap-4">
          <div className={cn("shrink-0", coverWidth)}>
            {line.slug ? (
              <Link href={`/books/${line.slug}`} className="focus-brass block rounded-sm">
                <BookCover
                  title={line.title}
                  author={line.author}
                  coverImage={line.coverImage}
                  slug={line.slug}
                  sizes="64px"
                  compact
                  className="shadow-cover"
                />
              </Link>
            ) : (
              <BookCover
                title={line.title}
                author={line.author}
                coverImage={line.coverImage}
                sizes="64px"
                compact
                className="shadow-cover"
              />
            )}
          </div>

          <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
            <div className="min-w-0">
              {line.slug ? (
                <Link
                  href={`/books/${line.slug}`}
                  className="focus-brass block rounded-sm font-serif text-[0.9375rem] leading-snug text-fg hover:text-brass-200"
                >
                  {line.title}
                </Link>
              ) : (
                <p className="font-serif text-[0.9375rem] leading-snug text-fg">{line.title}</p>
              )}
              <FormatTag format={line.format} />
              <p className="mt-1.5 text-xs text-fg-subtle tnum">
                {line.quantity} × {formatPrice(line.unitPrice)}
              </p>
            </div>

            <p className="shrink-0 text-[0.9375rem] font-medium text-fg tnum">
              {formatPrice(lineTotal(line))}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function OrderTotals({
  subtotal,
  delivery,
  total,
  totalLabel = "Total",
  className,
}: {
  subtotal: number;
  delivery: DeliveryLine;
  /** Defaults to the subtotal, because postage is never added to the charge. */
  total?: number;
  totalLabel?: string;
  className?: string;
}) {
  const due = total ?? subtotal;

  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="text-fg-muted">Subtotal</span>
        <span className="text-fg tnum">{formatPrice(subtotal)}</span>
      </div>

      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="text-fg-muted">Delivery</span>
        <span
          className={cn(
            "tnum",
            delivery.kind === "free" ? "font-medium text-brass-300" : "text-fg-muted",
          )}
        >
          {deliveryValueLabel(delivery)}
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3.5">
        <span className="text-[0.8125rem] font-medium text-fg">{totalLabel}</span>
        <span className="font-serif text-[1.375rem] leading-none text-[#f4f5f8] tnum">
          {formatPrice(due)}
        </span>
      </div>

    </div>
  );
}

export function OrderSummary({
  lines,
  delivery,
  heading = "Order summary",
  headingId,
  total,
  totalLabel,
  footer,
  className,
}: {
  lines: SummaryLine[];
  delivery: DeliveryLine;
  heading?: string;
  headingId?: string;
  total?: number;
  totalLabel?: string;
  footer?: React.ReactNode;
  className?: string;
}) {
  const subtotal = linesSubtotal(lines);
  const count = linesItemCount(lines);

  return (
    <section
      aria-labelledby={headingId}
      aria-label={headingId ? undefined : heading}
      className={cn("surface p-5 sm:p-6", className)}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={headingId} className="eyebrow-muted">
          {heading}
        </h2>
        <p className="text-xs text-fg-subtle tnum">
          {count} {count === 1 ? "item" : "items"}
        </p>
      </div>

      <OrderLines lines={lines} className="mt-5" />

      <OrderTotals
        subtotal={subtotal}
        delivery={delivery}
        total={total}
        totalLabel={totalLabel}
        className="mt-5 border-t border-line pt-5"
      />

      {footer}
    </section>
  );
}
