"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { CHART, CHART_MARGIN } from "@/components/admin/chart-theme";
import { ChartFigure } from "@/components/admin/charts/ChartFigure";
import { ChartTooltip } from "@/components/admin/charts/ChartTooltip";
import { formatCount, mediumDate, type WeekPoint } from "@/components/admin/metrics";

/** Accounts created per week, Monday-anchored. */
export function NewCustomersChart({ data }: { data: WeekPoint[] }) {
  const total = data.reduce((sum, point) => sum + point.customers, 0);

  if (total === 0) {
    return (
      <p className="py-10 text-center text-[0.875rem] text-fg-subtle">
        No accounts have been created in the last {data.length} weeks.
      </p>
    );
  }

  const mean = total / data.length;

  return (
    <ChartFigure
      label={`New customer accounts per week, last ${data.length} weeks`}
      caption={
        <>
          <span className="tnum">{formatCount(total)}</span> new{" "}
          {total === 1 ? "account" : "accounts"} across {data.length}{" "}
          {data.length === 1 ? "week" : "weeks"} — an average of{" "}
          <span className="tnum">{mean.toFixed(1)}</span> a week. Weeks start on Monday.
        </>
      }
      captionClassName="border-t border-line pt-3 text-[0.8125rem] text-fg-muted"
      columns={["New accounts"]}
      rows={data.map((point) => ({
        key: `Week of ${mediumDate(point.weekStart)}`,
        cells: [formatCount(point.customers)],
      }))}
    >
      <div className="h-[168px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={CHART_MARGIN} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              minTickGap={16}
              interval="preserveStartEnd"
              tickMargin={8}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={28}
              allowDecimals={false}
              tickFormatter={(value: number) => formatCount(value)}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as WeekPoint | undefined;
                if (!active || !point) return null;
                return (
                  <ChartTooltip
                    title={`Week of ${mediumDate(point.weekStart)}`}
                    rows={[
                      {
                        label: "New customers",
                        value: formatCount(point.customers),
                        colour: CHART.brass,
                      },
                    ]}
                  />
                );
              }}
            />
            <Bar
              dataKey="customers"
              fill={CHART.brass}
              fillOpacity={0.72}
              radius={[2, 2, 0, 0]}
              maxBarSize={26}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFigure>
  );
}
