import Link from "next/link";

import { FormatBadge, OrderRef, OrderStatusBadge } from "@/components/admin/StatusBadge";
import { shortDate, type AdminOrderRow } from "@/components/admin/metrics";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPrice } from "@/lib/utils";

export function RecentOrdersTable({ orders }: { orders: AdminOrderRow[] }) {
  if (orders.length === 0) {
    return (
      <p className="py-10 text-center text-[0.875rem] text-fg-subtle">
        No orders have been placed yet. They will appear here the moment one is.
      </p>
    );
  }

  return (
    <Table>
      <TableCaption className="px-4 text-left md:px-5">
        The most recent {orders.length} orders of any status. Select a reference to open the
        order.
      </TableCaption>

      <TableHeader>
        <TableRow>
          <TableHead scope="col">Order</TableHead>
          <TableHead scope="col">Customer</TableHead>
          <TableHead scope="col" className="hidden md:table-cell">
            Format
          </TableHead>
          <TableHead scope="col" className="text-right">
            Total
          </TableHead>
          <TableHead scope="col">Status</TableHead>
          <TableHead scope="col" className="hidden sm:table-cell">
            Placed
          </TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id}>
            <TableCell>
              <Link
                href={`/admin/orders/${order.id}`}
                className="focus-brass rounded-sm transition-colors hover:text-brass-200"
              >
                <OrderRef id={order.id} />
              </Link>
            </TableCell>

            <TableCell>
              <span className="block max-w-[12rem] truncate text-fg">
                {order.customerName ?? "—"}
              </span>
              <span className="block max-w-[12rem] truncate text-[0.75rem] text-fg-subtle">
                {order.customerEmail}
              </span>
            </TableCell>

            <TableCell className="hidden md:table-cell">
              <FormatBadge format={order.format} />
            </TableCell>

            <TableCell className="tnum text-right font-medium text-fg">
              {formatPrice(order.totalAmount)}
            </TableCell>

            <TableCell>
              <OrderStatusBadge status={order.status} />
            </TableCell>

            <TableCell className="tnum hidden whitespace-nowrap text-fg-subtle sm:table-cell">
              {shortDate(order.createdAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
