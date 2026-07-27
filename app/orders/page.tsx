import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { EmptyState } from "@/components/books/EmptyState";
import { BookCover } from "@/components/books/BookCover";
import { OrderStatusBadge } from "@/components/commerce/OrderStatusBadge";
import { formatLabel } from "@/components/commerce/lines";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import {
  type OrderWithDetail,
  getUserOrders,
  isAwaitingAction,
  orderItemCount,
  orderRef,
} from "@/lib/orders";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My orders",
  description: "Every order you have placed with Stand Firm Publishing.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/signin?callbackUrl=/orders");

  const orders = await getUserOrders(session.user.id);
  const open = orders.filter(isAwaitingAction);
  const settled = orders.filter((order) => !isAwaitingAction(order));

  return (
    <>
      <PageHeader
        eyebrow="Your account"
        title="My orders"
        lede="Every order you have placed with us, newest first. Open one for the delivery address, tracking and payment record."
      >
        {orders.length > 0 && (
          <p className="text-[0.8125rem] text-fg-subtle">
            <span className="tnum">{orders.length}</span>{" "}
            {orders.length === 1 ? "order" : "orders"}
            {open.length > 0 && (
              <>
                <span aria-hidden className="mx-2 text-fg-subtle/60">
                  ·
                </span>
                <span className="text-brass-300">
                  <span className="tnum">{open.length}</span> in progress
                </span>
              </>
            )}
          </p>
        )}
      </PageHeader>

      <div className="container-page pt-10 pb-20 md:pt-12 md:pb-24">
        {orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="When you buy a paperback or an ebook it will be listed here, with its progress and delivery details."
            action={
              <>
                <Button asChild>
                  <Link href="/books">Browse the catalogue</Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/books/new-releases">New releases</Link>
                </Button>
              </>
            }
          />
        ) : (
          <div className="max-w-[56rem] space-y-14">
            {open.length > 0 && (
              <OrderGroup
                heading="In progress"
                note="These are with us — you will get an email at each stage."
                orders={open}
              />
            )}
            {settled.length > 0 && (
              <OrderGroup
                heading={open.length > 0 ? "Completed" : "All orders"}
                orders={settled}
              />
            )}
          </div>
        )}
      </div>
    </>
  );
}

function OrderGroup({
  heading,
  note,
  orders,
}: {
  heading: string;
  note?: string;
  orders: OrderWithDetail[];
}) {
  const id = `group-${heading.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <section aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5 border-b border-line pb-3">
        <h2 id={id} className="eyebrow-muted">
          {heading}
        </h2>
        {note && <p className="text-xs text-fg-subtle">{note}</p>}
      </div>

      <ul>
        {orders.map((order) => (
          <OrderRow key={order.id} order={order} />
        ))}
      </ul>
    </section>
  );
}

function OrderRow({ order }: { order: OrderWithDetail }) {
  const count = orderItemCount(order);
  const shown = order.items.slice(0, 3);
  const extra = order.items.length - shown.length;

  return (
    <li className="border-b border-line">
      <Link
        href={`/orders/${order.id}`}
        className="focus-brass group -mx-3 flex flex-col gap-4 rounded-md px-3 py-5 transition-colors duration-150 hover:bg-white/[0.02] sm:flex-row sm:items-center sm:gap-6"
      >
        {/* Covers */}
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
          {shown.map((item) => (
            <div key={item.id} className="w-8">
              <BookCover
                title={item.book.title}
                author={item.book.author}
                coverImage={item.book.coverImage}
                slug={item.book.slug}
                sizes="32px"
                compact
              />
            </div>
          ))}
          {extra > 0 && (
            <span className="text-xs text-fg-subtle tnum">+{extra}</span>
          )}
        </div>

        {/* Reference + meta */}
        <div className="min-w-0 flex-1">
          <p className="font-serif text-[1.0625rem] leading-snug text-fg group-hover:text-brass-200">
            Order <span className="tnum">{orderRef(order.id)}</span>
          </p>
          <p className="mt-1 line-clamp-1 text-[0.8125rem] text-fg-muted">
            {order.items.map((item) => item.book.title).join(", ")}
          </p>
          <p className="mt-1 text-xs text-fg-subtle">
            <span className="tnum">{formatDate(order.createdAt)}</span>
            <span aria-hidden className="mx-2 text-fg-subtle/60">
              ·
            </span>
            <span className="tnum">{count}</span> {count === 1 ? "item" : "items"}
            <span aria-hidden className="mx-2 text-fg-subtle/60">
              ·
            </span>
            {formatLabel(order.format)}
          </p>
        </div>

        {/* Status + total */}
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <OrderStatusBadge status={order.status} />
          <span className="text-[0.9375rem] font-medium text-fg tnum">
            {formatPrice(order.totalAmount)}
          </span>
          <ChevronRight
            aria-hidden
            className="hidden size-4 shrink-0 text-fg-subtle transition-colors group-hover:text-brass-300 sm:block"
          />
        </div>
      </Link>
    </li>
  );
}
