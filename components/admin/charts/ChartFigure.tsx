import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type ChartDataRow = {
  /** Row header — the date, category or bucket the figures belong to. */
  key: string;
  cells: string[];
};

/**
 * Every admin chart is wrapped in this.
 *
 * An SVG plot is unreadable to a screen reader however well it is labelled, so
 * the chart itself is `aria-hidden` and the same numbers are published either
 * as a visually-hidden data table or as a visible legend. The `<figcaption>`
 * says in words what is being measured and over what window. Nothing in an
 * admin chart is ever available only to people who can see it.
 */
export function ChartFigure({
  label,
  caption,
  columns,
  rows,
  legend,
  children,
  className,
  captionClassName,
  showCaption = true,
}: {
  /** Accessible name for the figure, e.g. "Revenue and orders by day". */
  label: string;
  /** One sentence saying what is measured and over what window. */
  caption: ReactNode;
  /** Column headers for the hidden data table, after the row header. */
  columns: string[];
  rows: ChartDataRow[];
  /**
   * A visible legend that already states every figure. When supplied it stands
   * in for the hidden table rather than duplicating it.
   */
  legend?: ReactNode;
  children: ReactNode;
  className?: string;
  captionClassName?: string;
  /** Set false where the surrounding card already carries the description. */
  showCaption?: boolean;
}) {
  return (
    <figure
      className={cn("m-0 flex flex-col gap-3", className)}
      aria-label={label}
    >
      <div aria-hidden="true">{children}</div>

      {legend ?? (
        // `overflow: hidden` is not honoured on a table box, so `sr-only` has to
        // go on a wrapping div or the table widens the page on small screens.
        <div className="sr-only">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Period</th>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row">{row.key}</th>
                  {row.cells.map((cell, index) => (
                    <td key={`${row.key}-${columns[index] ?? index}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCaption && (
        <figcaption
          className={cn(
            "text-[0.75rem] leading-relaxed text-fg-subtle",
            captionClassName,
          )}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
