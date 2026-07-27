"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { CoverThumb } from "@/components/admin/CoverThumb";
import {
  formatCount,
  formatPercent,
  share,
  type TitleStat,
} from "@/components/admin/metrics";
import { SortableHead, type SortDirection } from "@/components/admin/SortableHead";
import { Badge } from "@/components/ui/badge";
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

type SortKey = "revenue" | "units" | "title" | "stock";

/**
 * Best sellers for the window: units, revenue, the share of total revenue each
 * title accounts for, and how those units split between paperback and download.
 *
 * Sorting is client-side over the rows already on the page — the whole
 * catalogue is small, and a round trip to reorder six rows would be silly.
 */
export function TopTitlesTable({
  titles,
  windowDays,
}: {
  titles: TitleStat[];
  windowDays: number;
}) {
  const [key, setKey] = useState<SortKey>("revenue");
  const [direction, setDirection] = useState<SortDirection>("descending");

  const totalRevenue = useMemo(
    () => titles.reduce((sum, title) => sum + title.revenue, 0),
    [titles],
  );

  const sorted = useMemo(() => {
    const sign = direction === "ascending" ? 1 : -1;
    return [...titles].sort((a, b) => {
      if (key === "title") return sign * a.title.localeCompare(b.title);
      if (key === "units") return sign * (a.units - b.units || a.revenue - b.revenue);
      if (key === "stock") return sign * (a.stock - b.stock);
      return sign * (a.revenue - b.revenue || a.units - b.units);
    });
  }, [titles, key, direction]);

  function sortBy(next: SortKey) {
    if (next === key) {
      setDirection((previous) => (previous === "ascending" ? "descending" : "ascending"));
      return;
    }
    setKey(next);
    // Titles read best A–Z; every figure reads best largest first.
    setDirection(next === "title" ? "ascending" : "descending");
  }

  if (titles.length === 0) {
    return (
      <p className="py-10 text-center text-[0.875rem] text-fg-subtle">
        No titles have sold in the last {windowDays} days.
      </p>
    );
  }

  const sortState = (candidate: SortKey): SortDirection | "none" =>
    key === candidate ? direction : "none";

  return (
    <Table>
      <TableCaption className="px-4 text-left md:px-5">
        Every catalogue title by revenue taken in the last {windowDays} days. Share is of{" "}
        <span className="tnum">{formatPrice(totalRevenue)}</span> total. Cancelled orders are
        excluded.
      </TableCaption>

      <TableHeader>
        <TableRow>
          <SortableHead
            label="Title"
            state={sortState("title")}
            onSort={() => sortBy("title")}
          />
          <SortableHead
            label="Units"
            align="right"
            state={sortState("units")}
            onSort={() => sortBy("units")}
          />
          <SortableHead
            label="Revenue"
            align="right"
            state={sortState("revenue")}
            onSort={() => sortBy("revenue")}
          />
          <TableHead scope="col" className="hidden text-right md:table-cell">
            Share
          </TableHead>
          <TableHead scope="col" className="hidden lg:table-cell">
            Format split
          </TableHead>
          <SortableHead
            label="Stock"
            align="right"
            className="hidden sm:table-cell"
            state={sortState("stock")}
            onSort={() => sortBy("stock")}
          />
        </TableRow>
      </TableHeader>

      <TableBody>
        {sorted.map((title) => {
          const revenueShare = share(title.revenue, totalRevenue);
          const digitalShare = share(title.digitalUnits, title.units);

          return (
            <TableRow key={title.bookId}>
              <TableCell className="py-3">
                <div className="flex items-center gap-3">
                  <CoverThumb
                    title={title.title}
                    author={title.author}
                    coverImage={title.coverImage}
                    slug={title.slug}
                  />
                  <div className="min-w-0">
                    <Link
                      href={`/books/${title.slug}`}
                      className="focus-brass block rounded-sm font-serif text-[0.9375rem] leading-snug font-medium text-fg transition-colors hover:text-brass-200"
                    >
                      {title.title}
                    </Link>
                    <p className="tnum mt-0.5 text-[0.75rem] text-fg-subtle">
                      {formatCount(title.orders)} {title.orders === 1 ? "order" : "orders"}
                      <span className="md:hidden"> · {formatPercent(revenueShare)} of revenue</span>
                      <span className="sm:hidden"> · {formatCount(title.stock)} in stock</span>
                    </p>
                  </div>
                </div>
              </TableCell>

              <TableCell className="tnum text-right text-fg">
                {formatCount(title.units)}
              </TableCell>

              <TableCell className="tnum text-right font-medium text-fg">
                {formatPrice(title.revenue)}
              </TableCell>

              <TableCell className="tnum hidden text-right md:table-cell">
                {formatPercent(revenueShare, 1)}
              </TableCell>

              <TableCell className="hidden lg:table-cell">
                {title.units === 0 ? (
                  <span className="text-fg-subtle">—</span>
                ) : (
                  <div className="min-w-[7rem]">
                    <div
                      className="flex h-1.5 overflow-hidden rounded-full bg-white/6"
                      aria-hidden="true"
                    >
                      <span
                        className="block bg-brass-400/80"
                        style={{ width: `${(1 - digitalShare) * 100}%` }}
                      />
                      <span
                        className="block bg-info/80"
                        style={{ width: `${digitalShare * 100}%` }}
                      />
                    </div>
                    <p className="tnum mt-1.5 text-[0.6875rem] text-fg-subtle">
                      {formatCount(title.physicalUnits)} print ·{" "}
                      {formatCount(title.digitalUnits)} digital
                    </p>
                  </div>
                )}
              </TableCell>

              <TableCell className="hidden text-right sm:table-cell">
                <div className="flex items-center justify-end gap-2">
                  <span className="tnum text-fg">{formatCount(title.stock)}</span>
                  {title.lowStock && <Badge variant="warn">Low</Badge>}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
