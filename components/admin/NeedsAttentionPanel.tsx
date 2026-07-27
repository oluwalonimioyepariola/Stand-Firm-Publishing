import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import { OrderRef } from "@/components/admin/StatusBadge";
import {
  formatCount,
  ORDER_STATUS_LABEL,
  type AdminAnalytics,
  type AdminOrderRow,
  type LowStockRow,
} from "@/components/admin/metrics";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";

/**
 * The only part of the dashboard that asks for an action. Three queues:
 * orders waiting on the publisher, digital orders never sent, and titles about
 * to run out. When all three are clear it says so, plainly.
 */
export function NeedsAttentionPanel({
  fulfilment,
  bookIdsBySlug,
}: {
  fulfilment: AdminAnalytics["fulfilment"];
  /** Editing a book needs its id; the low-stock rows already carry it. */
  bookIdsBySlug?: Record<string, string>;
}) {
  const { awaitingAction, digitalNotSent, lowStock } = fulfilment;
  const clear =
    awaitingAction.length === 0 && digitalNotSent.length === 0 && lowStock.length === 0;

  if (clear) {
    return (
      <div className="flex items-start gap-3 py-4">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden="true" />
        <div>
          <p className="text-[0.9375rem] text-fg">Nothing needs attention.</p>
          <p className="mt-1 text-[0.8125rem] text-fg-muted">
            Every order has been actioned, every digital copy has been sent, and no title is
            running low.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {awaitingAction.length > 0 && (
        <Queue
          title="Awaiting fulfilment"
          count={awaitingAction.length}
          hint="Oldest first"
        >
          {awaitingAction.map((order) => (
            <OrderQueueRow
              key={order.id}
              order={order}
              detail={`${ORDER_STATUS_LABEL[order.status]} · ${formatPrice(order.totalAmount)}`}
            />
          ))}
        </Queue>
      )}

      {digitalNotSent.length > 0 && (
        <Queue
          title="Digital copies not sent"
          count={digitalNotSent.length}
          hint="No download issued yet"
        >
          {digitalNotSent.map((order) => (
            <OrderQueueRow
              key={order.id}
              order={order}
              detail={`${formatCount(order.itemCount)} ${order.itemCount === 1 ? "file" : "files"} · ${formatPrice(order.totalAmount)}`}
            />
          ))}
        </Queue>
      )}

      {lowStock.length > 0 && (
        <Queue title="Low stock" count={lowStock.length} hint="Fewer than 10 copies">
          {lowStock.map((book) => (
            <LowStockQueueRow key={book.bookId} book={book} bookIdsBySlug={bookIdsBySlug} />
          ))}
        </Queue>
      )}
    </div>
  );
}

function Queue({
  title,
  count,
  hint,
  children,
}: {
  title: string;
  count: number;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-[0.8125rem] font-semibold text-fg">
          {title}
          <span className="tnum text-fg-subtle">{formatCount(count)}</span>
        </h3>
        <span className="text-[0.6875rem] text-fg-subtle">{hint}</span>
      </div>

      <ul className="mt-2 divide-y divide-line">{children}</ul>
    </div>
  );
}

function OrderQueueRow({ order, detail }: { order: AdminOrderRow; detail: string }) {
  return (
    <li>
      <Link
        href={`/admin/orders/${order.id}`}
        className="focus-brass group -mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-white/[0.03]"
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2">
            <OrderRef id={order.id} />
            <span className="truncate text-[0.8125rem] text-fg-muted">
              {order.customerName ?? order.customerEmail}
            </span>
          </p>
          <p className="tnum mt-0.5 text-[0.75rem] text-fg-subtle">{detail}</p>
        </div>

        <Badge variant={order.ageDays >= 5 ? "bad" : order.ageDays >= 2 ? "warn" : "quiet"}>
          {order.ageDays === 0 ? "Today" : `${order.ageDays}d`}
        </Badge>

        <ArrowRight
          className="size-3.5 shrink-0 text-fg-subtle transition-transform duration-200 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

function LowStockQueueRow({
  book,
  bookIdsBySlug,
}: {
  book: LowStockRow;
  bookIdsBySlug?: Record<string, string>;
}) {
  const id = bookIdsBySlug?.[book.slug] ?? book.bookId;

  return (
    <li>
      <Link
        href={`/admin/books/${id}/edit`}
        className="focus-brass group -mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-white/[0.03]"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-[0.9375rem] font-medium text-fg">{book.title}</p>
          <p className="mt-0.5 text-[0.75rem] text-fg-subtle">{book.author}</p>
        </div>

        <Badge variant={book.stock === 0 ? "bad" : "warn"}>
          {book.stock === 0 ? "Out of stock" : `${book.stock} left`}
        </Badge>

        <ArrowRight
          className="size-3.5 shrink-0 text-fg-subtle transition-transform duration-200 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}
