import { EbookDownload } from "@/components/commerce/EbookDownload";
import type { Metadata } from "next";
import Link from "next/link";

import { AddressBlock } from "@/components/commerce/AddressBlock";
import { ClearBasketOnMount } from "@/components/commerce/ClearBasketOnMount";
import { OrderSummary } from "@/components/commerce/OrderSummary";
import { OrderStatusBadge } from "@/components/commerce/OrderStatusBadge";
import {
  type SummaryLine,
  deliveryForPlacedOrder,
} from "@/components/commerce/lines";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import {
  type OrderWithDetail,
  getConfirmationOrder,
  orderRef,
} from "@/lib/orders";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order Confirmed",
  description: "Thank you for your order from Stand Firm Publishing.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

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

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    session_id?: string;
    order_id?: string;
    direct?: string;
  }>;
}) {
  const {
    session_id: sessionId,
    order_id: orderId,
    direct,
  } = await searchParams;
  const session = await auth();

  const order = session?.user?.id
    ? await getConfirmationOrder({
        userId: session.user.id,
        orderId,
        sessionId,
      })
    : null;

  if (
    !order ||
    order.payment?.status !== "PAID" ||
    order.status === "CANCELLED"
  ) {
    return (
      <PageHeader
        eyebrow="Orders"
        title={
          order?.status === "CANCELLED"
            ? "Order cancelled"
            : "Awaiting confirmation"
        }
        lede="Check My Orders for the latest status."
      >
        <Link href="/orders">My Orders</Link>
      </PageHeader>
    );
  }
  const reference = { label: "Order reference", value: orderRef(order.id) };
  const digital = order.format === "DIGITAL";
  const downloads = order.items.filter(
    (item) => item.format === "DIGITAL" && item.book.digitalFileUrl?.trim(),
  );
  return (
    <>
      {direct !== "1" && (
        <ClearBasketOnMount
          purchased={order?.items.map((item) => ({
            bookId: item.bookId,
            format: item.format,
          }))}
        />
      )}

      <PageHeader
        eyebrow={
          order && order.totalAmount === 0
            ? "Order Confirmed"
            : "Payment Received"
        }
        title="Thank You"
        lede={
          order
            ? digital
              ? downloads.length
                ? "Your ebook is ready. You can download it again from My Orders."
                : "Your ebook request is recorded. No file is available to download yet."
              : "Your order is with us. We pack and post every parcel by hand from the United Kingdom."
            : "Awaiting confirmation."
        }
      >
        {reference && (
          <dl className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <div className="min-w-0">
              <dt className="eyebrow-muted">{reference.label}</dt>
              <dd className="mt-1.5 font-serif text-xl break-all text-[#f4f5f8] tnum">
                {reference.value}
              </dd>
            </div>

            {order && (
              <>
                <div>
                  <dt className="eyebrow-muted">Placed</dt>
                  <dd className="mt-1.5 text-[0.9375rem] text-fg-muted tnum">
                    {formatDate(order.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="eyebrow-muted">Status</dt>
                  <dd className="mt-2">
                    <OrderStatusBadge status={order.status} />
                  </dd>
                </div>
              </>
            )}
          </dl>
        )}
      </PageHeader>

      <div className="container-page pt-10 pb-20 md:pt-12 md:pb-24">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-14">
          <div className="min-w-0">
            {digital && (
              <div className="my-5 space-y-3">
                {downloads.map(({ id, book }) => (
                  <EbookDownload
                    key={id}
                    itemId={id}
                    title={book.title}

                    autoOrderId={downloads.length === 1 ? order.id : undefined}
                  />
                ))}
                {downloads.length < order.items.length && (
                  <p className="text-sm text-fg-muted">
                    Some files are unavailable. Please contact us with your
                    order reference if you need help.
                  </p>
                )}
              </div>
            )}
            <section aria-labelledby="what-next">
              <h2 id="what-next" className="display-3">
                What happens next
              </h2>

              <ol className="mt-6 max-w-[58ch] divide-y divide-line border-t border-line">
                {(digital ? DIGITAL_STEPS : PHYSICAL_STEPS).map(
                  (step, index) => (
                    <li key={step.title} className="flex gap-4 py-5">
                      <span
                        aria-hidden
                        className="mt-0.5 shrink-0 font-serif text-[0.9375rem] text-brass-400 tnum"
                      >
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-[0.9375rem] font-medium text-fg">
                          {step.title}
                        </p>
                        <p className="mt-1 text-[0.875rem] leading-relaxed text-fg-muted">
                          {step.body}
                        </p>
                      </div>
                    </li>
                  ),
                )}
              </ol>
            </section>

            {order && !digital && order.shippingLine1 && (
              <section aria-labelledby="delivery-to" className="mt-12">
                <h2 id="delivery-to" className="eyebrow-muted">
                  Delivering to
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
                  className="mt-4"
                />
                <p className="mt-4 max-w-[58ch] text-xs leading-relaxed text-fg-subtle">
                  Wrong address? Reply to your confirmation email straight away
                  and we will change it if the parcel has not gone out.
                </p>
              </section>
            )}

            <div className="mt-12 flex flex-wrap gap-3 border-t border-line pt-8">
              {order ? (
                <Button asChild>
                  <Link href={`/orders/${order.id}`}>View This Order</Link>
                </Button>
              ) : (
                <Button asChild>
                  <Link href="/orders">Go to My Orders</Link>
                </Button>
              )}
              <Button variant="outline" asChild>
                <Link href="/books">Back to the Catalogue</Link>
              </Button>
            </div>

            {!order && (
              <p className="mt-6 max-w-[58ch] text-[0.875rem] leading-relaxed text-fg-muted">
                Your order will appear under{" "}
                <Link
                  href="/orders"
                  className="focus-brass rounded-sm text-brass-300 underline underline-offset-4 hover:text-brass-200"
                >
                  my orders
                </Link>{" "}
                as soon as Stripe confirms the payment to us — usually within a
                minute. If it is still missing in an hour,{" "}
                <Link
                  href="/contact"
                  className="focus-brass rounded-sm text-brass-300 underline underline-offset-4 hover:text-brass-200"
                >
                  send us the reference
                </Link>{" "}
                and we will find it.
              </p>
            )}
          </div>

          {order && (
            <aside className="min-w-0">
              <OrderSummary
                lines={orderLines(order)}
                delivery={deliveryForPlacedOrder(order.format)}
                heading="What you ordered"
                headingId="ordered-heading"
                total={order.totalAmount}
                totalLabel="Paid"
                showNote={false}
              />
            </aside>
          )}
        </div>
      </div>
    </>
  );
}

const PHYSICAL_STEPS = [
  {
    title: "A confirmation email",
    body: "Sent to the address on your payment, with everything you ordered listed out.",
  },
  {
    title: "We pack and post it",
    body: "Orders placed before 1pm on a working day usually go out the same day, by Royal Mail 48.",
  },
  {
    title: "A dispatch email",
    body: "You will hear from us again when the parcel leaves us, with a tracking number where we use one.",
  },
];

const DIGITAL_STEPS = [
  {
    title: "A confirmation email",
    body: "When all files are ready, we’ll also try to send your links by email.",
  },
  {
    title: "Download the file",
    body: "If the download doesn’t start, select the available title above or visit My Orders.",
  },
  {
    title: "If it does not arrive",
    body: "Check your spam folder first, then contact us with your order reference and we will resend it.",
  },
];
