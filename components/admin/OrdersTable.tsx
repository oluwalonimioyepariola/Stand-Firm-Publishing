"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { OrderFormat, OrderStatus } from "@prisma/client";
import { Search } from "lucide-react";

import {
  formatCount,
  mediumDate,
  ORDER_FORMATS,
  ORDER_FORMAT_LABEL,
  ORDER_STATUSES,
  ORDER_STATUS_LABEL,
  shortDate,
  type AdminOrderRow,
} from "@/components/admin/metrics";
import { SortableHead, type SortDirection } from "@/components/admin/SortableHead";
import {
  FormatBadge,
  OrderRef,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/StatusBadge";
import { EmptyState } from "@/components/books/EmptyState";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatPrice } from "@/lib/utils";

type StatusFilter = OrderStatus | "ALL";
type FormatFilter = OrderFormat | "ALL";

/** Sum of everything that is actually trade — cancellations are not. */
function tradeValue(rows: AdminOrderRow[]): number {
  return rows.reduce(
    (sum, order) => (order.status === "CANCELLED" ? sum : sum + order.totalAmount),
    0,
  );
}

export function OrdersTable({ orders }: { orders: AdminOrderRow[] }) {
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [format, setFormat] = useState<FormatFilter>("ALL");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [direction, setDirection] = useState<SortDirection>("descending");

  /**
   * Everything except the status filter. The segmented status row shows a count
   * and a value per status, and those have to reflect the other filters —
   * otherwise the tab you are looking at disagrees with the table under it.
   */
  const scoped = useMemo(() => {
    const needle = query.trim().toLowerCase();
    // Date inputs are `yyyy-mm-dd`; compare on the same shape to sidestep
    // timezone drift entirely.
    const fromKey = from || null;
    const toKey = to || null;

    return orders.filter((order) => {
      if (format !== "ALL" && order.format !== format) return false;

      const day = order.createdAt.slice(0, 10);
      if (fromKey && day < fromKey) return false;
      if (toKey && day > toKey) return false;

      if (!needle) return true;
      return (
        order.customerEmail.toLowerCase().includes(needle) ||
        (order.customerName ?? "").toLowerCase().includes(needle) ||
        order.id.toLowerCase().includes(needle) ||
        order.id.slice(-6).toLowerCase().includes(needle) ||
        (order.trackingNumber ?? "").toLowerCase().includes(needle)
      );
    });
  }, [orders, format, query, from, to]);

  const filtered = useMemo(() => {
    const rows = status === "ALL" ? scoped : scoped.filter((order) => order.status === status);
    const sign = direction === "ascending" ? 1 : -1;
    return [...rows].sort(
      (a, b) =>
        sign * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    );
  }, [scoped, status, direction]);

  const segments = useMemo(() => {
    const all = {
      key: "ALL" as StatusFilter,
      label: "All",
      count: scoped.length,
      value: tradeValue(scoped),
    };
    return [
      all,
      ...ORDER_STATUSES.map((option) => {
        const rows = scoped.filter((order) => order.status === option);
        return {
          key: option as StatusFilter,
          label: ORDER_STATUS_LABEL[option],
          count: rows.length,
          value: tradeValue(rows),
        };
      }),
    ];
  }, [scoped]);

  const filtering =
    query.trim().length > 0 || format !== "ALL" || status !== "ALL" || Boolean(from || to);

  function clearFilters() {
    setQuery("");
    setStatus("ALL");
    setFormat("ALL");
    setFrom("");
    setTo("");
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        title="No orders yet"
        description="Orders appear here as soon as a customer checks out — physical and digital alike."
        action={
          <Button variant="outline" asChild>
            <Link href="/admin/books">Review the catalogue</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Segmented status row. Doubles as the per-status totals. */}
      <div
        role="group"
        aria-label="Filter by order status"
        className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0"
      >
        {segments.map((segment) => {
          const active = status === segment.key;
          return (
            <button
              key={segment.key}
              type="button"
              aria-pressed={active}
              onClick={() => setStatus(segment.key)}
              className={cn(
                "focus-brass min-w-[7.5rem] shrink-0 rounded-lg border px-3.5 py-2.5 text-left transition-colors duration-150",
                active
                  ? "border-line-brass bg-brass-400/8"
                  : "border-line bg-ink-850 hover:bg-white/[0.03]",
              )}
            >
              <span
                className={cn(
                  "block text-[0.75rem] font-medium",
                  active ? "text-brass-200" : "text-fg-muted",
                )}
              >
                {segment.label}
              </span>
              <span className="tnum mt-1 block text-[1.0625rem] leading-none font-medium text-fg">
                {formatCount(segment.count)}
              </span>
              <span className="tnum mt-1 block text-[0.6875rem] text-fg-subtle">
                {formatPrice(segment.value)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_9rem_10rem_10rem]">
        <Field>
          <Label htmlFor="order-search">Search</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-subtle"
              aria-hidden="true"
            />
            <Input
              id="order-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Reference, email, name or tracking number"
              className="pl-10"
            />
          </div>
        </Field>

        <Field>
          <Label htmlFor="order-format">Format</Label>
          <Select
            id="order-format"
            value={format}
            onChange={(event) => setFormat(event.target.value as FormatFilter)}
          >
            <option value="ALL">All formats</option>
            {ORDER_FORMATS.map((option) => (
              <option key={option} value={option}>
                {ORDER_FORMAT_LABEL[option]}
              </option>
            ))}
          </Select>
        </Field>

        <Field>
          <Label htmlFor="order-from">Placed from</Label>
          <Input
            id="order-from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(event) => setFrom(event.target.value)}
            className="tnum [color-scheme:dark]"
          />
        </Field>

        <Field>
          <Label htmlFor="order-to">Placed until</Label>
          <Input
            id="order-to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
            className="tnum [color-scheme:dark]"
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="tnum text-[0.8125rem] text-fg-subtle">
          {formatCount(filtered.length)} of {formatCount(orders.length)}{" "}
          {orders.length === 1 ? "order" : "orders"} · {formatPrice(tradeValue(filtered))}{" "}
          excluding cancellations
        </p>

        {filtering && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No orders match these filters"
          description="Widen the status, format or date range, or clear the search."
          action={
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <ul className="flex flex-col gap-3 sm:hidden">
            {filtered.map((order) => (
              <li key={order.id} className="rounded-lg border border-line bg-ink-850 p-3">
                <Link href={`/admin/orders/${order.id}`} className="focus-brass block rounded-sm">
                  <div className="flex items-center justify-between gap-2">
                    <OrderRef id={order.id} />
                    <OrderStatusBadge status={order.status} />
                  </div>

                  <p className="mt-2 truncate text-[0.875rem] text-fg">
                    {order.customerName ?? order.customerEmail}
                  </p>
                  <p className="truncate text-[0.75rem] text-fg-subtle">{order.customerEmail}</p>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="tnum text-[0.875rem] font-medium text-fg">
                      {formatPrice(order.totalAmount)}
                    </span>
                    <span className="flex items-center gap-2">
                      <FormatBadge format={order.format} />
                      <span className="tnum text-[0.75rem] text-fg-subtle">
                        {shortDate(order.createdAt)}
                      </span>
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden rounded-lg border border-line bg-ink-850 sm:block">
            <Table>
              <TableCaption className="px-4 pb-4 text-left">
                Orders{filtering ? " matching the current filters" : ""}, with payment state and
                the day each was placed.
              </TableCaption>

              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Order</TableHead>
                  <TableHead scope="col">Customer</TableHead>
                  <TableHead scope="col" className="hidden xl:table-cell">
                    Titles
                  </TableHead>
                  <TableHead scope="col" className="hidden md:table-cell">
                    Format
                  </TableHead>
                  <TableHead scope="col" className="text-right">
                    Total
                  </TableHead>
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col" className="hidden lg:table-cell">
                    Payment
                  </TableHead>
                  <SortableHead
                    label="Placed"
                    state={direction}
                    onSort={() =>
                      setDirection((previous) =>
                        previous === "ascending" ? "descending" : "ascending",
                      )
                    }
                  />
                </TableRow>
              </TableHeader>

              <TableBody>
                {filtered.map((order) => (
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
                      <span className="block max-w-[11rem] truncate text-fg">
                        {order.customerName ?? "—"}
                      </span>
                      <span className="block max-w-[11rem] truncate text-[0.75rem] text-fg-subtle">
                        {order.customerEmail}
                      </span>
                    </TableCell>

                    <TableCell className="hidden xl:table-cell">
                      <span className="block max-w-[14rem] truncate">
                        {order.titles.join(", ") || "—"}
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

                    <TableCell className="hidden lg:table-cell">
                      {order.paymentStatus ? (
                        <PaymentStatusBadge status={order.paymentStatus} />
                      ) : (
                        <span className="text-fg-subtle">None</span>
                      )}
                    </TableCell>

                    <TableCell className="tnum whitespace-nowrap text-fg-subtle">
                      {mediumDate(order.createdAt)}
                      <span className="mt-0.5 block text-[0.6875rem]">
                        {order.ageDays === 0 ? "today" : `${order.ageDays}d ago`}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
