import { sale } from "./recordScope";
import { prisma } from "@/lib/prisma";
import { isAdminEmail } from "@/lib/admin";
import { formatPrice } from "@/lib/utils";
import {
  Records,
  Results,
  Summary,
  Customer,
  Sort,
  pagination,
  type Filters,
} from "./Records";
import { recordDate } from "./recordDates";

export async function CustomersTable({ f }: { f: Filters }) {
  const { needle } = f;
  const activity = {
    createdAt: f.range.dates,
    ...sale,
  };
  const accounts = f.range.invalid
    ? []
    : await prisma.user.findMany({
        where: {
          ...(f.range.from ? { orders: { some: activity } } : {}),
          ...(f.q
            ? {
                OR: [
                  { id: needle },
                  { email: needle },
                  { name: needle },
                  { phone: needle },
                ],
              }
            : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          orders: {
            where: activity,
            orderBy: { createdAt: "asc" },
            select: {
              totalAmount: true,
              createdAt: true,
              payment: { select: { status: true, amount: true } },
            },
          },
        },
      });
  const rows = accounts.map(({ orders, ...user }) => ({
    ...user,
    orders: orders.length,
    first: orders[0]?.createdAt,
    last: orders.at(-1)?.createdAt,
    value: orders.reduce((sum, o) => sum + o.totalAmount, 0),
    revenue: orders.reduce(
      (sum, o) => sum + (o.payment?.status === "PAID" ? o.payment.amount : 0),
      0,
    ),
  }));
  const buyers = rows.filter((r) => r.orders > 0);
  const repeat = rows.filter((r) => r.orders > 1);
  const revenue = rows.reduce((sum, r) => sum + r.revenue, 0);
  const filtered =
    f.status === "REPEAT"
      ? repeat
      : f.status === "BUYERS"
        ? buyers
        : f.status === "NONE" && !f.range.from
          ? rows.filter((r) => !r.orders)
          : rows;
  const { skip, take } = pagination(f, filtered.length);
  const sorted = filtered.sort((a, b) => {
    const delta =
      f.sort === "name"
        ? (a.name || a.email).localeCompare(b.name || b.email)
        : f.sort === "orders"
          ? a.orders - b.orders
          : f.sort === "joined"
            ? +a.createdAt - +b.createdAt
            : f.sort === "last"
              ? (a.last?.getTime() || 0) - (b.last?.getTime() || 0)
              : a.revenue - b.revenue;
    return (
      (f.direction === "asc" ? 1 : -1) * (delta || a.id.localeCompare(b.id))
    );
  });
  return (
    <Records
      f={f}
      title="Customers"
      description={
        f.range.from
          ? "Customers with paid or free orders in this period. Cancelled orders are excluded."
          : "All accounts. Totals include paid and free orders, excluding cancellations."
      }
      placeholder="Name, email or phone"
      controls={
        <>
          <select
            name="status"
            aria-label="Customer activity"
            defaultValue={f.status}
          >
            <option value="">All customers</option>
            <option value="BUYERS">Has ordered</option>
            <option value="REPEAT">Repeat customers</option>
            {!f.range.from && <option value="NONE">No orders</option>}
          </select>
          <input type="hidden" name="sort" value={f.sort} />
          <input type="hidden" name="dir" value={f.direction} />
        </>
      }
    >
      <Summary
        items={[
          [f.range.from ? "Active accounts" : "Accounts", rows.length],
          ["Ordered", buyers.length],
          ["Repeat customers", repeat.length],
          [
            "Average revenue",
            formatPrice(buyers.length ? revenue / buyers.length : 0),
            "Per ordering customer",
          ],
        ]}
      />
      <Results total={filtered.length} f={f}>
        <table aria-label="Customers">
          <thead>
            <tr>
              <Sort label="Customer" field="name" f={f} />
              <Sort label="Orders" field="orders" f={f} />
              <Sort label="Last order" field="last" f={f} />
              <Sort label="Revenue" field="revenue" f={f} />
              <th>Order value</th>
              <th>First order</th>
              <Sort label="Joined" field="joined" f={f} />
            </tr>
          </thead>
          <tbody>
            {sorted.slice(skip, skip + take).map((c) => (
              <tr key={c.id}>
                <td>
                  <Customer f={f} user={c} />
                  <small>
                    {[
                      isAdminEmail(c.email) && "Admin",
                      c.orders > 1 && "Repeat",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </td>
                <td>{c.orders}</td>
                <td>{c.last ? recordDate(c.last) : "—"}</td>
                <td>{formatPrice(c.revenue)}</td>
                <td>{formatPrice(c.value)}</td>
                <td>{c.first ? recordDate(c.first) : "—"}</td>
                <td>{recordDate(c.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Results>
    </Records>
  );
}
