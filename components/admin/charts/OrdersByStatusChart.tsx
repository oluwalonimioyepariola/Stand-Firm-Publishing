"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { STATUS_COLOUR } from "@/components/admin/chart-theme";
import { ChartFigure } from "@/components/admin/charts/ChartFigure";
import { ChartTooltip } from "@/components/admin/charts/ChartTooltip";
import {
  formatCount,
  formatPercent,
  share,
  type OrderStatusSlice,
} from "@/components/admin/metrics";
import { formatPrice } from "@/lib/utils";

/** Orders by status for the window — horizontal bars, real counts alongside. */
export function OrdersByStatusChart({
  data,
  windowDays,
}: {
  data: OrderStatusSlice[];
  windowDays: number;
}) {
  const total = data.reduce((sum, slice) => sum + slice.count, 0);

  if (total === 0) {
    return (
      <p className="py-10 text-center text-[0.875rem] text-fg-subtle">
        No orders were placed in the last {windowDays} days.
      </p>
    );
  }

  return (
    <ChartFigure
      label={`Orders by status, last ${windowDays} days`}
      caption={`Every order placed in the last ${windowDays} days, counted by its current status. Cancellations are included here — they are excluded from revenue.`}
      showCaption={false}
      columns={["Orders", "Share of orders", "Order value"]}
      rows={data.map((slice) => ({
        key: slice.label,
        cells: [
          formatCount(slice.count),
          formatPercent(share(slice.count, total)),
          formatPrice(slice.revenue),
        ],
      }))}
      legend={
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-4">
          {data.map((slice) => (
            <div key={slice.key} className="flex items-baseline justify-between gap-2">
              <dt className="flex items-center gap-2 text-[0.8125rem] text-fg-muted">
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: STATUS_COLOUR[slice.key] }}
                />
                {slice.label}
              </dt>
              <dd className="tnum text-[0.8125rem] font-medium text-fg">
                {formatCount(slice.count)}
                <span className="ml-1.5 text-[0.6875rem] font-normal text-fg-subtle">
                  {formatPercent(share(slice.count, total))}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      }
    >
      <div className="h-[168px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 8, bottom: 0, left: 0 }}
            barCategoryGap={10}
            accessibilityLayer
          >
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="label"
              width={80}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
              content={({ active, payload }) => {
                const slice = payload?.[0]?.payload as OrderStatusSlice | undefined;
                if (!active || !slice) return null;
                return (
                  <ChartTooltip
                    title={slice.label}
                    rows={[
                      {
                        label: "Orders",
                        value: formatCount(slice.count),
                        colour: STATUS_COLOUR[slice.key],
                      },
                      { label: "Value", value: formatPrice(slice.revenue) },
                      { label: "Share", value: formatPercent(share(slice.count, total)) },
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="count" radius={[0, 2, 2, 0]} isAnimationActive={false} maxBarSize={18}>
              {data.map((slice) => (
                <Cell key={slice.key} fill={STATUS_COLOUR[slice.key]} fillOpacity={0.85} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFigure>
  );
}
