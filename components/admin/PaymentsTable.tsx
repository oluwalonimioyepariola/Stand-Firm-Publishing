import { freeOrder as free } from "./recordScope";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import { PAYMENT_STATUSES, PAYMENT_STATUS_LABEL } from "./metrics";
import { FormatBadge, OrderRef, PaymentStatusBadge } from "./StatusBadge";
import { Reference } from "./CopyButton";
import {
  Records,
  Results,
  Summary,
  Customer,
  pagination,
  type Filters,
} from "./Records";
import { recordDate } from "./recordDates";

export async function PaymentsTable({ f }: { f: Filters }) {
  const { needle } = f;
  const userId = f.read("user") || undefined;
  const status = PAYMENT_STATUSES.find((k) => k === f.status);
  const where: Prisma.OrderWhereInput = {
    userId,
    createdAt: f.range.dates,
    AND: [
      { OR: [{ payment: { isNot: null } }, { totalAmount: 0 }] },
      ...(f.q
        ? [
            {
              OR: [
                { id: needle },
                { user: { email: needle } },
                { user: { name: needle } },
                { payment: { stripePaymentId: needle } },
                { payment: { id: needle } },
                { payment: { stripeSessionId: needle } },
              ],
            },
          ]
        : []),
    ],
  };
  const transaction: Prisma.OrderWhereInput = { NOT: free };
  const filter = {
    AND: [
      where,
      f.status === "FREE"
        ? { AND: [free, { status: { not: "CANCELLED" as const } }] }
        : status
          ? { ...transaction, payment: { status } }
          : {},
    ],
  };
  const [total, freeCount, groups, paid] = f.range.invalid
    ? ([0, 0, [], null] as const)
    : await Promise.all([
        prisma.order.count({ where: filter }),
        prisma.order.count({
          where: { AND: [where, free], status: { not: "CANCELLED" } },
        }),
        prisma.payment.groupBy({
          by: ["status"],
          where: { order: { AND: [where, transaction] } },
          _count: true,
          _sum: { amount: true },
        }),
        prisma.payment.aggregate({
          where: {
            status: "PAID",
            order: { ...where, status: { not: "CANCELLED" } },
          },
          _sum: { amount: true },
        }),
      ]);
  const { skip, take } = pagination(f, total);
  const rows = total
    ? await prisma.order.findMany({
        where: filter,
        skip,
        take,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
          id: true,
          status: true,
          format: true,
          createdAt: true,
          totalAmount: true,
          user: { select: { id: true, name: true, email: true } },
          payment: {
            select: {
              amount: true,
              status: true,
              createdAt: true,
              stripePaymentId: true,
              stripeSessionId: true,
            },
          },
        },
      })
    : [];
  const group = (key: string) => groups.find((g) => g.status === key);
  return (
    <Records
      f={f}
      title="Payments"
      description={
        <>
          Review transactions and payment status by order date.{" "}
          {userId && (
            <Link href={f.href("/admin/users/" + userId)}>Customer orders</Link>
          )}
        </>
      }
      placeholder="Customer, order or Stripe reference"
      controls={
        <>
          {userId && <input type="hidden" name="user" value={userId} />}
          <select
            name="status"
            aria-label="Payment status"
            defaultValue={f.status}
          >
            <option value="">All statuses</option>
            <option value="FREE">Free</option>
            {PAYMENT_STATUSES.map((k) => (
              <option key={k} value={k}>
                {PAYMENT_STATUS_LABEL[k]}
              </option>
            ))}
          </select>
        </>
      }
    >
      <Summary
        items={[
          [
            "Recorded revenue",
            formatPrice(paid?._sum.amount || 0),
            "Paid · excl. cancelled",
          ],
          [
            "Free orders",
            freeCount,
            "Excl. cancelled",
            f.href(undefined, { status: "FREE", page: "" }),
          ],
          ...(["PENDING", "REFUNDED", "FAILED"] as const).map(
            (k) =>
              [
                PAYMENT_STATUS_LABEL[k],
                formatPrice(group(k)?._sum.amount || 0),
                (group(k)?._count || 0) + " transactions",
                f.href(undefined, { status: k, page: "" }),
              ] as [string, string, string, string],
          ),
        ]}
      />
      <Results total={total} f={f}>
        <table aria-label="Payment history">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Amount</th>
              <th>Payment</th>
              <th>Ordered</th>
              <th>Format</th>
              <th>Stripe reference</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => {
              const p = o.payment;
              const href = f.href("/admin/orders/" + o.id, { back: f.href() });
              return (
                <tr key={o.id}>
                  <td>
                    <Link href={href}>
                      <OrderRef id={o.id} />
                    </Link>
                    {o.status === "CANCELLED" && <small>Cancelled</small>}
                  </td>
                  <td>
                    <Customer f={f} user={o.user} />
                  </td>
                  <td>{formatPrice(p?.amount ?? 0)}</td>
                  <td>
                    <Link href={href + "#payment"}>
                      {!p ||
                      (!o.totalAmount && !p.amount && p.status === "PAID") ? (
                        "Free"
                      ) : (
                        <PaymentStatusBadge status={p.status} />
                      )}
                    </Link>
                  </td>
                  <td>{recordDate(o.createdAt)}</td>
                  <td>
                    <FormatBadge format={o.format} />
                  </td>
                  <td>
                    <Reference
                      value={p?.stripePaymentId || p?.stripeSessionId || null}
                      label="Copy Stripe reference"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Results>
    </Records>
  );
}
