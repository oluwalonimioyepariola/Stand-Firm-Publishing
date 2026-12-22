"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { PaymentStatus } from "@prisma/client";
import { Search } from "lucide-react";

import { Reference } from "@/components/admin/CopyButton";
import {
  formatCount,
  mediumDate,
  PAYMENT_STATUSES,
  PAYMENT_STATUS_LABEL,
  type AdminPaymentRow,
} from "@/components/admin/metrics";
import { FormatBadge, OrderRef, PaymentStatusBadge } from "@/components/admin/StatusBadge";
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
import { formatPrice } from "@/lib/utils";

type StatusFilter = PaymentStatus | "ALL";

export function PaymentsTable({ payments }: { payments: AdminPaymentRow[] }) {
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return payments.filter((payment) => {
      if (status !== "ALL" && payment.status !== status) return false;
      if (!needle) return true;
      return (
        payment.customerEmail.toLowerCase().includes(needle) ||
        (payment.customerName ?? "").toLowerCase().includes(needle) ||
        payment.orderId.toLowerCase().includes(needle) ||
        (payment.reference ?? "").toLowerCase().includes(needle)
      );
    });
  }, [payments, status, query]);

  const filteredVolume = filtered.reduce((sum, payment) => sum + payment.amount, 0);

  if (payments.length === 0) {
    return (
      <EmptyState
        title="No payments yet"
        description="Stripe writes a record here for every checkout — successful, pending or refunded."
        action={
          <Button variant="outline" asChild>
            <Link href="/admin/orders">Review Orders</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
        <Field>
          <Label htmlFor="payment-search">Search</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-subtle"
              aria-hidden="true"
            />
            <Input
              id="payment-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Customer, order id or Stripe reference"
              className="pl-10"
            />
          </div>
        </Field>

        <Field>
          <Label htmlFor="payment-status">Status</Label>
          <Select
            id="payment-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
          >
            <option value="ALL">All statuses</option>
            {PAYMENT_STATUSES.map((option) => (
              <option key={option} value={option}>
                {PAYMENT_STATUS_LABEL[option]}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <p aria-live="polite" className="tnum text-[0.8125rem] text-fg-subtle">
        {formatCount(filtered.length)} of {formatCount(payments.length)}{" "}
        {payments.length === 1 ? "payment" : "payments"} · {formatPrice(filteredVolume)} shown
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="No payments match these filters"
          description="Try another status, or clear the search."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setStatus("ALL");
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="rounded-lg border border-line bg-ink-850">
          <Table>
            <TableCaption className="px-4 pb-4 text-left">
              Every Stripe payment record, newest first. The reference is the Stripe payment
              intent — copy it to look the charge up in the Stripe dashboard.
            </TableCaption>

            <TableHeader>
              <TableRow>
                <TableHead scope="col">Order</TableHead>
                <TableHead scope="col">Customer</TableHead>
                <TableHead scope="col" className="hidden lg:table-cell">
                  Format
                </TableHead>
                <TableHead scope="col" className="text-right">
                  Amount
                </TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col" className="hidden sm:table-cell">
                  Date
                </TableHead>
                <TableHead scope="col" className="hidden min-w-[13rem] lg:table-cell">
                  Stripe reference
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filtered.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>
                    <Link
                      href={`/admin/orders/${payment.orderId}`}
                      className="focus-brass rounded-sm transition-colors hover:text-brass-200"
                    >
                      <OrderRef id={payment.orderId} />
                    </Link>
                  </TableCell>

                  <TableCell>
                    <span className="block max-w-[11rem] truncate text-fg">
                      {payment.customerName ?? "—"}
                    </span>
                    <span className="block max-w-[11rem] truncate text-[0.75rem] text-fg-subtle">
                      {payment.customerEmail}
                    </span>
                  </TableCell>

                  <TableCell className="hidden lg:table-cell">
                    {payment.format ? <FormatBadge format={payment.format} /> : "—"}
                  </TableCell>

                  <TableCell className="tnum text-right font-medium text-fg">
                    {formatPrice(payment.amount)}
                  </TableCell>

                  <TableCell>
                    <PaymentStatusBadge status={payment.status} />
                  </TableCell>

                  <TableCell className="tnum hidden whitespace-nowrap text-fg-subtle sm:table-cell">
                    {mediumDate(payment.createdAt)}
                  </TableCell>

                  <TableCell className="hidden max-w-[15rem] lg:table-cell">
                    <Reference value={payment.reference} label="Copy Stripe payment id" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
