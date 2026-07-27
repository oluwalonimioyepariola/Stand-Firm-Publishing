"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

import { formatCount, mediumDate, type AdminCustomerRow } from "@/components/admin/metrics";
import { SortableHead, type SortDirection } from "@/components/admin/SortableHead";
import { EmptyState } from "@/components/books/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

type SortKey = "name" | "orders" | "revenue" | "lastOrder" | "joined";

const time = (value: string | null) => (value ? new Date(value).getTime() : 0);

/**
 * Every account, with what it has spent. Read-only by design: there is nothing
 * here that deletes, suspends or edits a customer.
 */
export function CustomersTable({ customers }: { customers: AdminCustomerRow[] }) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("revenue");
  const [direction, setDirection] = useState<SortDirection>("descending");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = customers.filter((customer) => {
      if (!needle) return true;
      return (
        customer.email.toLowerCase().includes(needle) ||
        (customer.name ?? "").toLowerCase().includes(needle)
      );
    });

    const sign = direction === "ascending" ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sortKey === "name")
        return sign * (a.name ?? a.email).localeCompare(b.name ?? b.email);
      if (sortKey === "orders") return sign * (a.orders - b.orders || a.revenue - b.revenue);
      if (sortKey === "lastOrder") return sign * (time(a.lastOrderAt) - time(b.lastOrderAt));
      if (sortKey === "joined") return sign * (time(a.createdAt) - time(b.createdAt));
      return sign * (a.revenue - b.revenue || a.orders - b.orders);
    });
  }, [customers, query, sortKey, direction]);

  function sortBy(next: SortKey) {
    if (next === sortKey) {
      setDirection((previous) => (previous === "ascending" ? "descending" : "ascending"));
      return;
    }
    setSortKey(next);
    setDirection(next === "name" ? "ascending" : "descending");
  }

  const sortState = (candidate: SortKey): SortDirection | "none" =>
    sortKey === candidate ? direction : "none";

  if (customers.length === 0) {
    return (
      <EmptyState
        title="No customers yet"
        description="Accounts are created the first time somebody signs in with Google, and appear here immediately."
        action={
          <Button variant="outline" asChild>
            <Link href="/books">View the storefront catalogue</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="max-w-sm">
        <Field>
          <Label htmlFor="customer-search">Search</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-subtle"
              aria-hidden="true"
            />
            <Input
              id="customer-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name or email"
              className="pl-10"
            />
          </div>
        </Field>
      </div>

      <p aria-live="polite" className="tnum text-[0.8125rem] text-fg-subtle">
        {formatCount(filtered.length)} of {formatCount(customers.length)}{" "}
        {customers.length === 1 ? "customer" : "customers"}
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="Nobody matches that search"
          description="Try part of an email address, or clear the search."
          action={
            <Button variant="outline" onClick={() => setQuery("")}>
              Clear search
            </Button>
          }
        />
      ) : (
        <div className="rounded-lg border border-line bg-ink-850">
          <Table>
            <TableCaption className="px-4 pb-4 text-left">
              Every account that has signed in, with its order count and lifetime value.
              Cancelled orders are excluded from both. Select a column heading to reorder.
            </TableCaption>

            <TableHeader>
              <TableRow>
                <SortableHead
                  label="Customer"
                  state={sortState("name")}
                  onSort={() => sortBy("name")}
                />
                <SortableHead
                  label="Orders"
                  align="right"
                  state={sortState("orders")}
                  onSort={() => sortBy("orders")}
                />
                <SortableHead
                  label="Lifetime value"
                  align="right"
                  state={sortState("revenue")}
                  onSort={() => sortBy("revenue")}
                />
                <TableHead scope="col" className="hidden text-right lg:table-cell">
                  Settled
                </TableHead>
                <TableHead scope="col" className="hidden sm:table-cell">
                  First order
                </TableHead>
                <SortableHead
                  label="Last order"
                  className="hidden sm:table-cell"
                  state={sortState("lastOrder")}
                  onSort={() => sortBy("lastOrder")}
                />
                <SortableHead
                  label="Joined"
                  className="hidden xl:table-cell"
                  state={sortState("joined")}
                  onSort={() => sortBy("joined")}
                />
              </TableRow>
            </TableHeader>

            <TableBody>
              {filtered.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="block max-w-[12rem] truncate text-fg">
                        {customer.name ?? "Unnamed"}
                      </span>
                      {customer.isAdmin && <Badge>Admin</Badge>}
                      {customer.orders > 1 && <Badge variant="quiet">Repeat</Badge>}
                    </span>
                    <span className="block max-w-[14rem] truncate text-[0.75rem] text-fg-subtle">
                      {customer.email}
                    </span>
                  </TableCell>

                  <TableCell className="tnum text-right text-fg">
                    {formatCount(customer.orders)}
                  </TableCell>

                  <TableCell className="tnum text-right font-medium text-fg">
                    {formatPrice(customer.revenue)}
                  </TableCell>

                  <TableCell className="tnum hidden text-right lg:table-cell">
                    {formatPrice(customer.paidRevenue)}
                  </TableCell>

                  <TableCell className="tnum hidden whitespace-nowrap text-fg-subtle sm:table-cell">
                    {customer.firstOrderAt ? mediumDate(customer.firstOrderAt) : "—"}
                  </TableCell>

                  <TableCell className="tnum hidden whitespace-nowrap text-fg-subtle sm:table-cell">
                    {customer.lastOrderAt ? mediumDate(customer.lastOrderAt) : "—"}
                  </TableCell>

                  <TableCell className="tnum hidden whitespace-nowrap text-fg-subtle xl:table-cell">
                    {mediumDate(customer.createdAt)}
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
