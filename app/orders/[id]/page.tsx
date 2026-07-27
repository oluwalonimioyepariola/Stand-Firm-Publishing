import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { PaymentStatus } from "@prisma/client";
import { ArrowLeft, Download } from "lucide-react";

import { AddressBlock } from "@/components/commerce/AddressBlock";
import { OrderLines, OrderTotals } from "@/components/commerce/OrderSummary";
import { OrderStatusBadge } from "@/components/commerce/OrderStatusBadge";
import { OrderTimeline } from "@/components/commerce/OrderTimeline";
import {
  type SummaryLine,
  deliveryForPlacedOrder,
  linesSubtotal,
} from "@/components/commerce/lines";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { type OrderWithDetail, getUserOrder, orderItemCount, orderRef } from "@/lib/orders";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Order ${orderRef(id)}`,
    robots: { index: false, follow: false },
  };
}

const PAYMENT_VARIANT = {
  PENDING: "warn",
  PAID: "ok",
  FAILED: "bad",
  REFUNDED: "info",
} as const satisfies Record<PaymentStatus, "warn" | "ok" | "bad" | "info">;

const PAYMENT_LABEL = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
} as const satisfies Record<PaymentStatus, string>;

function orderLines(order: OrderWithDetail): SummaryLine[] {
  return order.items.map((item) => ({
    key: item.id,
    title: item.book.title,
    author: item.book.author,
    coverImage: item.book.coverImage,
    slug: item.book.slug,
    format: item.format,
    quantity: item.quantity,
    unitPrice: item.price,
  }));
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await auth();
  if (!session?.user?.id) redirect(`/auth/signin?callbackUrl=/orders/${id}`);

  // `getUserOrder` scopes the read to this user, so somebody else's order id is
  // indistinguishable from one that does not exist — which is what we want.
  const order = await getUserOrder(session.user.id, id);
  if (!order) notFound();

  const lines = orderLines(order);
  const count = orderItemCount(order);
  const digital = order.format === "DIGITAL";
  const downloads = order.items.filter((item) => item.book.digitalFileUrl);

  return (
    <>
      <header className="border-b border-line">
        <div className="container-page pt-14 pb-10 md:pt-20 md:pb-12">
          <Link
            href="/orders"
            className="focus-brass inline-flex items-center gap-2 rounded-sm text-[0.8125rem] text-fg-muted transition-colors hover:text-brass-300"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            All orders
          </Link>

          <div className="mt-6 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
            <div className="min-w-0">
              <p className="eyebrow">Order</p>
              <h1 className="display-2 mt-3 tnum">{orderRef(order.id)}</h1>
              <p className="mt-4 text-[0.9375rem] text-fg-muted">
                <span className="tnum">{formatDate(order.createdAt)}</span>
                <span aria-hidden className="mx-2 text-fg-subtle/60">
                  ·
                </span>
                <span className="tnum">{count}</span> {count === 1 ? "item" : "items"}
              </p>
            </div>

            <OrderStatusBadge status={order.status} className="mt-1 shrink-0" />
          </div>
        </div>
      </header>

      <div className="container-page pt-10 pb-20 md:pt-12 md:pb-24">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-14">
          {/* ── Main column ────────────────────────────────────────── */}
          <div className="min-w-0 space-y-12">
            <OrderTimeline order={order} />

            {order.adminComment && (
              <section aria-labelledby="publisher-note">
                <h2 id="publisher-note" className="eyebrow">
                  From the publisher
                </h2>
                <p className="mt-3 max-w-[62ch] border-l border-line-brass pl-4 text-[0.9375rem] leading-relaxed text-fg-muted">
                  {order.adminComment}
                </p>
              </section>
            )}

            <section aria-labelledby="items-heading">
              <h2 id="items-heading" className="eyebrow-muted">
                Items
              </h2>

              <OrderLines lines={lines} className="mt-5" coverWidth="w-12" />

              <OrderTotals
                subtotal={linesSubtotal(lines)}
                delivery={deliveryForPlacedOrder(order.format)}
                total={order.totalAmount}
                totalLabel="Paid"
                showNote={false}
                className="mt-6 max-w-sm border-t border-line pt-5"
              />
            </section>
          </div>

          {/* ── Side column ────────────────────────────────────────── */}
          <aside className="min-w-0 space-y-8">
            {!digital && order.shippingLine1 && (
              <section aria-labelledby="address-heading" className="surface p-5">
                <h2 id="address-heading" className="eyebrow-muted">
                  Delivery address
                </h2>
                <AddressBlock
                  address={{
                    name: order.shippingName,
                    line1: order.shippingLine1,
                    line2: order.shippingLine2,
                    city: order.shippingCity,
                    county: order.shippingCounty,
                    postcode: order.shippingPostcode,
                    country: order.shippingCountry,
                  }}
                  className="mt-3.5"
                />

                <div className="mt-5 border-t border-line pt-4">
                  <p className="eyebrow-muted">Tracking</p>
                  {order.trackingNumber ? (
                    <p className="mt-2 text-[0.9375rem] break-all text-fg tnum">
                      {order.trackingNumber}
                    </p>
                  ) : (
                    <p className="mt-2 text-[0.875rem] leading-relaxed text-fg-muted">
                      No tracking number yet. We add one here when the parcel is posted
                      with a tracked service.
                    </p>
                  )}
                </div>
              </section>
            )}

            {digital && (
              <section aria-labelledby="download-heading" className="surface p-5">
                <h2 id="download-heading" className="eyebrow-muted">
                  Your ebook
                </h2>

                <p className="mt-3.5 text-[0.875rem] leading-relaxed break-words text-fg-muted">
                  {order.digitalSentAt ? (
                    <>
                      Emailed to <span className="text-fg">{order.shippingEmail}</span> on{" "}
                      <span className="tnum">{formatDate(order.digitalSentAt)}</span>.
                    </>
                  ) : order.status === "DELIVERED" ? (
                    <>
                      Emailed to <span className="text-fg">{order.shippingEmail}</span>. If
                      you cannot find it, check your spam folder and then ask us to resend
                      it.
                    </>
                  ) : (
                    <>
                      Being emailed to{" "}
                      <span className="text-fg">{order.shippingEmail}</span> — usually
                      within a few minutes of payment.
                    </>
                  )}
                </p>

                {downloads.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t border-line pt-4">
                    {downloads.map((item) => (
                      <li key={item.id}>
                        <Button variant="outline" size="sm" className="w-full" asChild>
                          <a
                            href={item.book.digitalFileUrl ?? "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Download aria-hidden />
                            <span className="truncate">{item.book.title}</span>
                          </a>
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            <section aria-labelledby="payment-heading" className="surface p-5">
              <h2 id="payment-heading" className="eyebrow-muted">
                Payment
              </h2>

              <dl className="mt-3.5 space-y-3 text-[0.875rem]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-fg-muted">Status</dt>
                  <dd>
                    {order.payment ? (
                      <Badge variant={PAYMENT_VARIANT[order.payment.status]}>
                        {PAYMENT_LABEL[order.payment.status]}
                      </Badge>
                    ) : (
                      <Badge variant="quiet">Not recorded</Badge>
                    )}
                  </dd>
                </div>

                {order.payment && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-fg-muted">Taken</dt>
                    <dd className="text-fg tnum">{formatDate(order.payment.createdAt)}</dd>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <dt className="text-fg-muted">Method</dt>
                  <dd className="text-fg">Card via Stripe</dd>
                </div>
              </dl>

              <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-fg-subtle">
                Card details are held by Stripe. We never see or store them.
              </p>
            </section>

            <section aria-labelledby="help-heading" className="surface-quiet p-5">
              <h2 id="help-heading" className="eyebrow-muted">
                Something wrong?
              </h2>
              <p className="mt-3 text-[0.875rem] leading-relaxed text-fg-muted">
                Quote order <span className="text-fg tnum">{orderRef(order.id)}</span> and
                we will sort it out.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href="/contact">Contact us</Link>
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/delivery">Delivery &amp; returns</Link>
                </Button>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
