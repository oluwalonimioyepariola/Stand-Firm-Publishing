"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { CHART, FORMAT_COLOUR } from "@/components/admin/chart-theme";
import { ChartTooltip } from "@/components/admin/charts/ChartTooltip";
import { formatCount, formatPercent, share, type FormatSlice } from "@/components/admin/metrics";
import { formatPrice } from "@/lib/utils";

/**
 * Physical vs digital.
 *
 * The donut is decoration over two numbers, so it is `aria-hidden` and the
 * definition list beside it carries every figure — orders, revenue and share —
 * as real text.
 */
export function FormatSplitChart({
  data,
  windowDays,
}: {
  data: FormatSlice[];
  windowDays: number;
}) {
  const totalOrders = data.reduce((sum, slice) => sum + slice.count, 0);
  const totalRevenue = data.reduce((sum, slice) => sum + slice.revenue, 0);

  if (totalOrders === 0) {
    return (
      <p className="py-10 text-center text-[0.875rem] text-fg-subtle">
        No orders were placed in the last {windowDays} days, so there is nothing to split.
      </p>
    );
  }

  return (
    <figure
      className="m-0 flex flex-col gap-4"
      aria-label={`Physical versus digital orders, last ${windowDays} days`}
    >
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-6">
        <div className="relative h-[152px] w-[152px] shrink-0" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <Tooltip
                content={({ active, payload }) => {
                  const slice = payload?.[0]?.payload as FormatSlice | undefined;
                  if (!active || !slice) return null;
                  return (
                    <ChartTooltip
                      title={slice.label}
                      rows={[
                        {
                          label: "Orders",
                          value: formatCount(slice.count),
                          colour: FORMAT_COLOUR[slice.key],
                        },
                        { label: "Revenue", value: formatPrice(slice.revenue) },
                        {
                          label: "Share",
                          value: formatPercent(share(slice.count, totalOrders)),
                        },
                      ]}
                    />
                  );
                }}
              />
              <Pie
                data={data}
                dataKey="count"
                nameKey="label"
                innerRadius={48}
                outerRadius={70}
                paddingAngle={2}
                strokeWidth={1}
                stroke={CHART.surface}
                isAnimationActive={false}
              >
                {data.map((slice) => (
                  <Cell key={slice.key} fill={FORMAT_COLOUR[slice.key]} fillOpacity={0.9} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="tnum text-[1.125rem] font-medium text-fg">
              {formatCount(totalOrders)}
            </span>
            <span className="eyebrow-muted mt-0.5">Orders</span>
          </div>
        </div>

        <dl className="w-full min-w-0 flex-1 divide-y divide-line">
          {data.map((slice) => (
            <div
              key={slice.key}
              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <dt className="flex min-w-0 items-center gap-2 text-[0.875rem] text-fg">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ background: FORMAT_COLOUR[slice.key] }}
                />
                <span className="truncate">{slice.label}</span>
              </dt>
              <dd className="shrink-0 text-right">
                <span className="tnum block text-[0.875rem] font-medium text-fg">
                  {formatPrice(slice.revenue)}
                </span>
                <span className="tnum block text-[0.6875rem] text-fg-subtle">
                  {formatCount(slice.count)} orders ·{" "}
                  {formatPercent(share(slice.revenue, totalRevenue))} of revenue
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <figcaption className="border-t border-line pt-3 text-[0.75rem] leading-relaxed text-fg-subtle">
        Orders placed in the last {windowDays} days by delivery format, cancellations excluded.
        Shares are of {formatPrice(totalRevenue)} total revenue.
      </figcaption>
    </figure>
  );
}
