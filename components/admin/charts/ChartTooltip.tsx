import { cn } from "@/lib/utils";

export type TooltipRow = {
  label: string;
  value: string;
  /** Swatch colour — omit for a row that carries no series. */
  colour?: string;
};

/**
 * The one tooltip shell every admin chart uses: raised surface, hairline
 * border, tabular figures. Recharts' own `contentStyle` cannot express the
 * tokens, so charts pass `content={...}` and render this instead.
 */
export function ChartTooltip({
  title,
  rows,
  className,
}: {
  title: string;
  rows: TooltipRow[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "min-w-[9.5rem] rounded-md border border-line-strong bg-ink-800 px-3 py-2.5 shadow-pop",
        className,
      )}
    >
      <p className="text-[0.75rem] font-medium text-fg">{title}</p>

      <dl className="mt-2 flex flex-col gap-1.5">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4">
            <dt className="flex items-center gap-2 text-[0.75rem] text-fg-muted">
              {row.colour && (
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: row.colour }}
                />
              )}
              {row.label}
            </dt>
            <dd className="tnum text-[0.75rem] font-medium text-fg">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Chart legends are HTML, not `<Legend>`: easier to type and to theme. */
export function ChartLegend({
  items,
  className,
}: {
  items: { label: string; colour: string; dashed?: boolean; value?: string }[];
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}>
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2 text-[0.75rem] text-fg-muted">
          <span
            aria-hidden="true"
            className={cn("h-0 w-4 shrink-0 border-t-2", item.dashed && "border-dashed")}
            style={{ borderTopColor: item.colour }}
          />
          {item.label}
          {item.value && <span className="tnum text-fg">{item.value}</span>}
        </li>
      ))}
    </ul>
  );
}
