"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type SortDirection = "ascending" | "descending";

/**
 * A column header that sorts.
 *
 * The whole header is a real `<button>` inside the `<th>`, so it is reachable
 * by keyboard and announced as a control; `aria-sort` on the `<th>` tells a
 * screen reader which column is currently ordering the table and which way.
 */
export function SortableHead({
  label,
  state,
  onSort,
  align = "left",
  className,
}: {
  label: string;
  state: SortDirection | "none";
  onSort: () => void;
  align?: "left" | "right";
  className?: string;
}) {
  const active = state !== "none";
  const Icon = state === "ascending" ? ArrowUp : state === "descending" ? ArrowDown : ChevronsUpDown;

  return (
    <TableHead
      scope="col"
      aria-sort={active ? state : "none"}
      className={cn("p-0", className)}
    >
      <button
        type="button"
        onClick={onSort}
        className={cn(
          "focus-brass inline-flex h-10 w-full items-center gap-1.5 px-4 text-[0.6875rem] font-semibold tracking-[0.14em] uppercase transition-colors",
          align === "right" ? "justify-end" : "justify-start",
          active ? "text-fg" : "text-fg-subtle hover:text-fg",
        )}
      >
        {label}
        <Icon
          className={cn("size-3 shrink-0", active ? "text-brass-400" : "opacity-45")}
          aria-hidden="true"
        />
        <span className="sr-only">
          {state === "ascending"
            ? ", sorted ascending, activate to sort descending"
            : state === "descending"
              ? ", sorted descending, activate to sort ascending"
              : ", activate to sort by this column"}
        </span>
      </button>
    </TableHead>
  );
}
