import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { formatCount } from "@/components/admin/metrics";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { getAdminOrders } from "@/lib/analytics";

export const metadata: Metadata = { title: "Orders" };
export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const orders = await getAdminOrders();
  const open = orders.filter(
    (order) => order.status === "PENDING" || order.status === "PROCESSING",
  ).length;

  return (
    <>
      <AdminPageHeader
        eyebrow="Fulfilment"
        title="Orders"
        meta={
          <span className="tnum">
            {formatCount(orders.length)} {orders.length === 1 ? "order" : "orders"} ·{" "}
            {formatCount(open)} awaiting action
          </span>
        }
      />

      <OrdersTable orders={orders} />
    </>
  );
}
