"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { CHART } from "@/components/admin/chart-theme";
import { ChartFigure } from "@/components/admin/charts/ChartFigure";
import { ChartTooltip } from "@/components/admin/charts/ChartTooltip";
import {
  formatCompactMoney,
  formatCount,
  formatPercent,
  share,
  type CategoryStat,
} from "@/components/admin/metrics";
import { formatPrice } from "@/lib/utils";

/**
 * Revenue by book category for the window.
 *
 * Brass carries the leading category and the rest step down in opacity, so the
 * ranking reads without a second colour being introduced.
 */
export function CategoryChart({ data, windowDays }: { data: CategoryStat[]; windowDays: number }) {
  const total = data.reduce((sum, row) => sum + row.revenue, 0);
  const earning = data.filter((row) => row.revenue > 0);

  if (earning.length === 0) {
    return (
      <p className="py-10 text-center text-[0.875rem] text-fg-subtle">
        No category has taken any revenue in this window.
      </p>
    );
  }

  const height = Math.max(140, earning.length * 34);

  return (
    <ChartFigure
      label={`Revenue by category, last ${windowDays} days`}
      caption={`Line-item revenue rolled up by the category each title is filed under, last ${windowDays} days. Cancelled orders are excluded.`}
      showCaption={false}
      columns={["Revenue", "Share of revenue", "Units", "Orders", "Titles"]}
      rows={earning.map((row) => ({
        key: row.category,
        cells: [
          formatPrice(row.revenue),
          formatPercent(share(row.revenue, total), 1),
          formatCount(row.units),
          formatCount(row.orders),
          formatCount(row.titles),
        ],
      }))}
      legend={
        <dl className="divide-y divide-line border-t border-line">
          {data.map((row) => (
            <div key={row.category} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="min-w-0 truncate text-[0.8125rem] text-fg-muted">
                {row.category}
                <span className="tnum ml-2 text-[0.6875rem] text-fg-subtle">
                  {formatCount(row.titles)} {row.titles === 1 ? "title" : "titles"}
                </span>
              </dt>
              <dd className="shrink-0 text-right">
                <span className="tnum block text-[0.8125rem] font-medium text-fg">
                  {formatPrice(row.revenue)}
                </span>
                <span className="tnum block text-[0.6875rem] text-fg-subtle">
                  {formatPercent(share(row.revenue, total))} of revenue ·{" "}
                  {formatCount(row.units)} units
                </span>
              </dd>
            </div>
          ))}
        </dl>
      }
    >
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={earning}
            layout="vertical"
            margin={{ top: 0, right: 8, bottom: 0, left: 0 }}
            barCategoryGap={8}
          >
            <XAxis
              type="number"
              tickLine={false}
              axisLine={false}
              tickFormatter={(value: number) => formatCompactMoney(value)}
              height={20}
            />
            <YAxis
              type="category"
              dataKey="category"
              width={120}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as CategoryStat | undefined;
                if (!active || !row) return null;
                return (
                  <ChartTooltip
                    title={row.category}
                    rows={[
                      {
                        label: "Revenue",
                        value: formatPrice(row.revenue),
                        colour: CHART.brass,
                      },
                      { label: "Share", value: formatPercent(share(row.revenue, total)) },
                      { label: "Units", value: formatCount(row.units) },
                      { label: "Orders", value: formatCount(row.orders) },
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="revenue" radius={[0, 2, 2, 0]} maxBarSize={18} isAnimationActive={false}>
              {earning.map((row, index) => (
                <Cell
                  key={row.category}
                  fill={CHART.brass}
                  fillOpacity={Math.max(0.3, 0.9 - index * 0.13)}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFigure>
  );
}
