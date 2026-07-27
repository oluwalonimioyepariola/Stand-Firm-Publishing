import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Reference } from "@/components/admin/CopyButton";
import { CoverThumb } from "@/components/admin/CoverThumb";
import { formatCount, mediumDate, ORDER_FORMAT_LABEL } from "@/components/admin/metrics";
import { OrderControls } from "@/components/admin/OrderControls";
import { SectionCard } from "@/components/admin/SectionCard";
import {
  FormatBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/StatusBadge";
import { getAdminOrder } from "@/lib/analytics";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Order" };
export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getAdminOrder(id);

  if (!order) notFound();

  const itemsTotal = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const delivery = order.totalAmount - itemsTotal;
  const address = [
    order.shipping.line1,
    order.shipping.line2,
    order.shipping.city,
    order.shipping.county,
    order.shipping.postcode,
    order.shipping.country,
  ].filter(Boolean);

  return (
    <>
      <AdminPageHeader
        eyebrow="Fulfilment"
        title={`Order #${order.id.slice(-6).toUpperCase()}`}
        back={{ href: "/admin/orders", label: "Orders" }}
        meta={
          <span className="tnum">
            {mediumDate(order.createdAt)} ·{" "}
            {order.ageDays === 0 ? "placed today" : `${order.ageDays} days ago`} ·{" "}
            {ORDER_FORMAT_LABEL[order.format]}
          </span>
        }
        action={
          <div className="flex items-center gap-2">
            <FormatBadge format={order.format} />
            <OrderStatusBadge status={order.status} />
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-6">
          <SectionCard
            title="Items"
            description={`${formatCount(order.itemCount)} ${order.itemCount === 1 ? "copy" : "copies"}`}
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start gap-4 px-4 py-4 md:px-5">
                  <CoverThumb
                    title={item.title}
                    author={item.author}
                    coverImage={item.coverImage}
                    slug={item.slug}
                    width="w-14"
                  />

                  <div className="min-w-0 flex-1">
                    {item.slug ? (
                      <Link
                        href={`/books/${item.slug}`}
                        className="focus-brass rounded-sm font-serif text-[1rem] leading-snug font-medium text-fg transition-colors hover:text-brass-200"
                      >
                        {item.title}
                      </Link>
                    ) : (
                      <p className="font-serif text-[1rem] leading-snug font-medium text-fg">
                        {item.title}
                      </p>
                    )}
                    <p className="mt-0.5 text-[0.8125rem] text-fg-subtle">{item.author}</p>
                    <p className="tnum mt-1.5 text-[0.8125rem] text-fg-muted">
                      {ORDER_FORMAT_LABEL[item.format]} · {formatPrice(item.price)} ×{" "}
                      {item.quantity}
                    </p>
                  </div>

                  <p className="tnum shrink-0 text-[0.9375rem] font-medium text-fg">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>

            <dl className="border-t border-line px-4 py-4 md:px-5">
              <div className="flex items-center justify-between gap-4 text-[0.875rem]">
                <dt className="text-fg-muted">Items</dt>
                <dd className="tnum text-fg">{formatPrice(itemsTotal)}</dd>
              </div>

              {Math.abs(delivery) >= 0.01 && (
                <div className="mt-2 flex items-center justify-between gap-4 text-[0.875rem]">
                  <dt className="text-fg-muted">
                    {delivery > 0 ? "Delivery" : "Adjustment"}
                  </dt>
                  <dd className="tnum text-fg">{formatPrice(delivery)}</dd>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between gap-4 border-t border-line pt-3">
                <dt className="text-[0.9375rem] font-medium text-fg">Order total</dt>
                <dd className="tnum text-[1.125rem] font-medium text-fg">
                  {formatPrice(order.totalAmount)}
                </dd>
              </div>
            </dl>
          </SectionCard>

          <div className="grid gap-6 md:grid-cols-2">
            <SectionCard title="Customer">
              <dl className="flex flex-col gap-3 text-[0.875rem]">
                <div>
                  <dt className="eyebrow-muted">Name</dt>
                  <dd className="mt-1 text-fg">{order.customerName ?? "—"}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="eyebrow-muted">Email</dt>
                  <dd className="mt-1 truncate text-fg">{order.customerEmail}</dd>
                </div>
                <div>
                  <dt className="eyebrow-muted">Account</dt>
                  <dd className="tnum mt-1 text-fg-muted">{order.userId}</dd>
                </div>
              </dl>
            </SectionCard>

            <SectionCard
              title={order.format === "PHYSICAL" ? "Shipping address" : "Delivery"}
            >
              {order.format === "PHYSICAL" ? (
                address.length > 0 ? (
                  <address className="text-[0.875rem] leading-relaxed text-fg-muted not-italic">
                    <span className="block text-fg">{order.shipping.name ?? "—"}</span>
                    {address.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                ) : (
                  <p className="text-[0.875rem] text-fg-subtle">
                    No address was captured for this order.
                  </p>
                )
              ) : (
                <p className="text-[0.875rem] text-fg-muted">
                  Digital order — delivered by email to{" "}
                  <span className="text-fg">{order.shipping.email}</span>.
                  {order.digitalSentAt
                    ? ` Sent ${mediumDate(order.digitalSentAt)}.`
                    : " Not yet sent."}
                </p>
              )}

              {order.trackingNumber && (
                <p className="tnum mt-4 border-t border-line pt-3 text-[0.8125rem] text-fg-muted">
                  Tracking <span className="text-fg">{order.trackingNumber}</span>
                </p>
              )}
            </SectionCard>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <SectionCard title="Update order" description="Status, tracking and the customer note">
            <OrderControls order={order} />
          </SectionCard>

          <SectionCard title="Payment">
            {order.payment ? (
              <dl className="flex flex-col gap-3 text-[0.875rem]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-fg-muted">Status</dt>
                  <dd>
                    <PaymentStatusBadge status={order.payment.status} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-fg-muted">Amount</dt>
                  <dd className="tnum font-medium text-fg">
                    {formatPrice(order.payment.amount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-fg-muted">Taken</dt>
                  <dd className="tnum text-fg">{mediumDate(order.payment.createdAt)}</dd>
                </div>
                {order.payment.stripePaymentId && (
                  <div className="min-w-0">
                    <dt className="eyebrow-muted">Stripe payment</dt>
                    <dd className="mt-1.5 min-w-0">
                      <Reference
                        value={order.payment.stripePaymentId}
                        label="Copy Stripe payment id"
                        className="max-w-full"
                      />
                    </dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="text-[0.875rem] text-fg-subtle">
                No payment record is attached to this order. Free digital orders never create
                one.
              </p>
            )}
          </SectionCard>

          {order.adminComment && (
            <SectionCard title="Current customer note">
              <p className="text-[0.875rem] leading-relaxed text-fg-muted">
                {order.adminComment}
              </p>
            </SectionCard>
          )}
        </div>
      </div>
    </>
  );
}
