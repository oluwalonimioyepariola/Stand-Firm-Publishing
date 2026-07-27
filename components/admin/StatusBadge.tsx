import type { OrderFormat, OrderStatus, PaymentStatus } from "@prisma/client";

import {
  formatTone,
  ORDER_FORMAT_LABEL,
  ORDER_STATUS_LABEL,
  orderStatusTone,
  PAYMENT_STATUS_LABEL,
  paymentStatusTone,
} from "@/components/admin/metrics";
import { Badge } from "@/components/ui/badge";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge variant={orderStatusTone(status)}>{ORDER_STATUS_LABEL[status]}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge variant={paymentStatusTone(status)}>{PAYMENT_STATUS_LABEL[status]}</Badge>;
}

export function FormatBadge({ format }: { format: OrderFormat }) {
  return <Badge variant={formatTone(format)}>{ORDER_FORMAT_LABEL[format]}</Badge>;
}

/** Short, monospaced-feeling order reference: the last six characters. */
export function OrderRef({ id }: { id: string }) {
  return <span className="tnum text-[0.8125rem] text-fg">#{id.slice(-6).toUpperCase()}</span>;
}
