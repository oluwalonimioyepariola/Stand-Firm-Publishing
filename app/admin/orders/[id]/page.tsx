import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Reference } from "@/components/admin/CopyButton";
import { CoverThumb } from "@/components/admin/CoverThumb";
import { formatCount, ORDER_FORMAT_LABEL } from "@/components/admin/metrics";
import { OrderControls } from "@/components/admin/OrderControls";
import { SectionCard } from "@/components/admin/SectionCard";
import {
  FormatBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/StatusBadge";
import { prisma } from "@/lib/prisma";
import { records, type Query } from "@/components/admin/Records";
import { recordDate } from "@/components/admin/recordDates";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Order" };
export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
  searchParams,
}: {
  searchParams: Promise<Query>;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const f = await records("/admin/orders/" + id, await searchParams);
  const back = f.read("back");
  const safeBack =
    /^\/admin\/(orders|users(?:\/[a-zA-Z0-9_-]+)?|payments)(?:\?|$)/.test(back);
  const data = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, name: true } },
      payment: true,
      items: {
        include: {
          book: {
            select: {
              title: true,
              slug: true,
              author: true,
              coverImage: true,
              digitalFileUrl: true,
              visibility: true,
            },
          },
        },
      },
    },
  });
  if (!data) notFound();
  const order = {
    ...data,
    customerName: data.user.name,
    customerEmail: data.user.email,
    shipping: {
      name: data.shippingName,
      email: data.shippingEmail,
      line1: data.shippingLine1,
      line2: data.shippingLine2,
      city: data.shippingCity,
      county: data.shippingCounty,
      postcode: data.shippingPostcode,
      country: data.shippingCountry,
    },
    itemCount: data.items.reduce((n, i) => n + i.quantity, 0),
    items: data.items.map(({ book, ...item }) => ({
      ...item,
      title: book.title,
      slug: book.visibility === "published" ? book.slug : "",
      author: book.author,
      coverImage: book.coverImage,
      ready: Boolean(book.digitalFileUrl?.trim()),
    })),
  };
  const free =
    !order.totalAmount &&
    !order.payment?.amount &&
    (!order.payment || order.payment.status === "PAID");

  const itemsTotal = order.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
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
    <div className="min-w-0 [overflow-wrap:anywhere]">
      <AdminPageHeader
        eyebrow="Fulfilment"
        title={`Order #${order.id.slice(-6).toUpperCase()}`}
        back={{
          href: safeBack ? back : f.href("/admin/orders"),
          label: safeBack ? "Back to results" : "Orders",
        }}
        meta={
          <span className="tnum">
            {recordDate(order.createdAt)} · {ORDER_FORMAT_LABEL[order.format]}
          </span>
        }
        action={
          <div className="flex items-center gap-2">
            <FormatBadge format={order.format} />
            <OrderStatusBadge status={order.status} />
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <SectionCard
            title="Items"
            description={`${formatCount(order.itemCount)} ${order.itemCount === 1 ? "copy" : "copies"} · Current catalogue titles, original prices`}
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-4 px-4 py-4 md:px-5"
                >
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
                    <p className="mt-0.5 text-[0.8125rem] text-fg-subtle">
                      {item.author}
                    </p>
                    <p className="tnum mt-1.5 text-[0.8125rem] text-fg-muted">
                      {ORDER_FORMAT_LABEL[item.format]} ·{" "}
                      {formatPrice(item.price)} × {item.quantity}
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
                <dt className="text-[0.9375rem] font-medium text-fg">
                  Order total
                </dt>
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
                  <dd className="mt-1 truncate text-fg">
                    {order.customerEmail}
                  </dd>
                </div>
                <div>
                  <dt className="eyebrow-muted">Account</dt>
                  <dd className="tnum mt-1 text-fg-muted">
                    <Link
                      className="underline"
                      href={f.href("/admin/users/" + order.userId)}
                    >
                      View customer orders
                    </Link>
                  </dd>
                </div>
              </dl>
            </SectionCard>

            <SectionCard
              title={
                order.format === "PHYSICAL" ? "Shipping address" : "Delivery"
              }
            >
              {order.format === "PHYSICAL" ? (
                address.length > 0 ? (
                  <address className="text-[0.875rem] leading-relaxed text-fg-muted not-italic">
                    <span className="block text-fg">
                      {order.shipping.name ?? "—"}
                    </span>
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
                  Digital delivery address{" "}
                  <span className="text-fg">{order.customerEmail}</span>.
                  {order.digitalSentAt
                    ? ` Sent ${recordDate(order.digitalSentAt)}.`
                    : " Not yet sent."}
                </p>
              )}

              {order.trackingNumber && (
                <p className="tnum mt-4 border-t border-line pt-3 text-[0.8125rem] text-fg-muted">
                  Tracking{" "}
                  <span className="text-fg">{order.trackingNumber}</span>
                </p>
              )}
            </SectionCard>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <SectionCard
            title="Update order"
            description="Status, tracking and the customer note"
          >
            <OrderControls
              key={order.updatedAt.toISOString()}
              order={{
                id,
                status: order.status,
                format: order.format,
                updatedAt: order.updatedAt.toISOString(),
                digitalSentAt: order.digitalSentAt?.toISOString() ?? null,
                adminComment: order.adminComment,
                trackingNumber: order.trackingNumber,
                customerEmail: order.customerEmail,
                items: order.items.map(({ bookId, title, format, ready }) => ({
                  bookId,
                  title,
                  format,
                  ready,
                })),
                paid: order.payment?.status === "PAID",
              }}
            />
          </SectionCard>

          <div id="payment">
            <SectionCard title="Payment">
              <Link
                className="underline block mb-3"
                href={f.href("/admin/payments", { q: order.id })}
              >
                Payment history
              </Link>
              {order.payment ? (
                <dl className="flex flex-col gap-3 text-[0.875rem]">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-fg-muted">Status</dt>
                    <dd>
                      {free ? (
                        "Free order"
                      ) : (
                        <PaymentStatusBadge status={order.payment.status} />
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-fg-muted">Amount</dt>
                    <dd className="tnum font-medium text-fg">
                      {formatPrice(order.payment.amount)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-fg-muted">Recorded</dt>
                    <dd className="tnum text-fg">
                      {recordDate(order.payment.createdAt)}
                    </dd>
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
                  {free
                    ? "Free order"
                    : "No payment record is attached to this order."}
                </p>
              )}
            </SectionCard>
          </div>
          {order.adminComment && (
            <SectionCard title="Current customer note">
              <p className="text-[0.875rem] leading-relaxed text-fg-muted">
                {order.adminComment}
              </p>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}
