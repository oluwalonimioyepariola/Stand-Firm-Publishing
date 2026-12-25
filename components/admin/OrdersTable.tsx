import { freeOrder } from "./recordScope";
import Link from "next/link";
import type { Prisma, User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABEL,
  ORDER_FORMATS,
  ORDER_FORMAT_LABEL,
} from "./metrics";
import {
  FormatBadge,
  OrderRef,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "./StatusBadge";
import {
  Records,
  Results,
  Summary,
  Customer,
  pagination,
  type Filters,
} from "./Records";
import { recordDate } from "./recordDates";

export async function OrdersTable({
  f,
  user,
}: {
  f: Filters;
  user?: Pick<User, "id" | "name" | "email" | "phone" | "createdAt">;
}) {
  const format = ORDER_FORMATS.find(
    (x) => x === f.read("format").toUpperCase(),
  );
  const status = ORDER_STATUSES.find((x) => x === f.status);
  const { needle } = f;
  const scope: Prisma.OrderWhereInput = {
    createdAt: f.range.dates,
    userId: user?.id,
    format,
    ...(f.read("free") === "1"
      ? { AND: [freeOrder, { status: { not: "CANCELLED" as const } }] }
      : {}),
    ...(f.q
      ? {
          OR: [
            { id: needle },
            { trackingNumber: needle },
            { user: { name: needle } },
            { user: { email: needle } },
            { shippingEmail: needle },
            { items: { some: { book: { title: needle } } } },
          ],
        }
      : {}),
  };
  const groups = f.range.invalid
    ? []
    : await prisma.order.groupBy({
        by: ["status"],
        where: scope,
        _count: true,
        _sum: { totalAmount: true },
      });
  const total = groups
    .filter((g) => !status || g.status === status)
    .reduce((sum, g) => sum + g._count, 0);
  const { skip, take } = pagination(f, total);
  const rows = total
    ? await prisma.order.findMany({
        where: { ...scope, status },
        orderBy: [{ createdAt: f.direction }, { id: f.direction }],
        skip,
        take,
        select: {
          id: true,
          status: true,
          totalAmount: true,
          format: true,
          createdAt: true,
          user: { select: { id: true, name: true, email: true } },
          items: {
            select: { book: { select: { title: true } }, quantity: true },
          },
          payment: { select: { status: true, amount: true } },
        },
      })
    : [];
  const count = groups.reduce((sum, g) => sum + g._count, 0);
  const value = groups.reduce(
    (sum, g) => sum + (g.status === "CANCELLED" ? 0 : g._sum.totalAmount || 0),
    0,
  );
  return (
    <Records
      f={f}
      title={user ? user.name || user.email : "Orders"}
      back={
        user ? { href: f.href("/admin/users"), label: "Customers" } : undefined
      }
      description={
        user ? (
          <>
            <a href={"mailto:" + user.email}>{user.email}</a>{" "}
            {user.phone && " · " + user.phone} · Joined{" "}
            {recordDate(user.createdAt)} ·{" "}
            <Link href={f.href("/admin/payments", { user: user.id })}>
              Payment history
            </Link>
          </>
        ) : (
          "Track orders and fulfilment."
        )
      }
      placeholder="Customer, title, order or tracking"
      controls={
        <>
          <select name="format" aria-label="Format" defaultValue={format || ""}>
            <option value="">All formats</option>
            {ORDER_FORMATS.map((k) => (
              <option key={k} value={k}>
                {ORDER_FORMAT_LABEL[k]}
              </option>
            ))}
          </select>
          <select name="dir" aria-label="Order date" defaultValue={f.direction}>
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
          {status && <input type="hidden" name="status" value={status} />}
          {f.read("free") === "1" && (
            <label>
              <input type="checkbox" name="free" value="1" defaultChecked />
              Free only
            </label>
          )}
        </>
      }
    >
      <Summary
        items={[
          [
            "All orders",
            count,
            formatPrice(value) + " excl. cancelled",
            f.href(undefined, { status: "", page: "" }),
          ],
          ...ORDER_STATUSES.map((k) => {
            const g = groups.find((g) => g.status === k);
            return [
              ORDER_STATUS_LABEL[k],
              g ? g._count : 0,
              formatPrice(g ? g._sum.totalAmount || 0 : 0) + " order value",
              f.href(undefined, { status: k, page: "" }),
            ] as [string, number, string, string];
          }),
        ]}
      />
      {status && (
        <p className="mt-4">
          Showing {ORDER_STATUS_LABEL[status].toLowerCase()} orders ·{" "}
          <Link href={f.href(undefined, { status: "", page: "" })}>
            Show all statuses
          </Link>
        </p>
      )}
      <Results f={f} total={total}>
        <table aria-label="Orders">
          <thead>
            <tr>
              <th>Order</th>
              {!user && <th>Customer</th>}
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th>Payment</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => {
              const href = f.href("/admin/orders/" + o.id, { back: f.href() });
              return (
                <tr key={o.id}>
                  <td>
                    <Link href={href}>
                      <OrderRef id={o.id} />
                    </Link>
                  </td>
                  {!user && (
                    <td>
                      <Customer f={f} user={o.user} />
                    </td>
                  )}
                  <td>
                    <FormatBadge format={o.format} />
                    <small>
                      {o.items
                        .map((i) => i.quantity + " × " + i.book.title)
                        .join(", ")}
                    </small>
                  </td>
                  <td>{formatPrice(o.totalAmount)}</td>
                  <td>
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td>
                    <Link href={href + "#payment"}>
                      {!o.totalAmount &&
                      !o.payment?.amount &&
                      (!o.payment || o.payment.status === "PAID") ? (
                        "Free"
                      ) : o.payment ? (
                        <PaymentStatusBadge status={o.payment.status} />
                      ) : (
                        "None"
                      )}
                    </Link>
                  </td>
                  <td>{recordDate(o.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Results>
    </Records>
  );
}
