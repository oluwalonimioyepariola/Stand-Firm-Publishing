import type { OrderStatus } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_LABELS } from "@/lib/utils";

/**
 * The single source of truth for how an order status looks. Used by the order
 * list, the order detail header and the confirmation page — nothing else should
 * be colouring a status by hand.
 */
const STATUS_VARIANT = {
  PENDING: "warn",
  PROCESSING: "info",
  DELIVERED: "ok",
  CANCELLED: "bad",
} as const satisfies Record<OrderStatus, "warn" | "info" | "ok" | "bad">;

export function orderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status]?.label ?? status;
}

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <Badge variant={STATUS_VARIANT[status]} className={className}>
      {orderStatusLabel(status)}
    </Badge>
  );
}
