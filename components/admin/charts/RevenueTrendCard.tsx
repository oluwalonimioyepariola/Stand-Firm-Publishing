"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CHART, CHART_MARGIN } from "@/components/admin/chart-theme";
import { ChartFigure } from "@/components/admin/charts/ChartFigure";
import { ChartLegend, ChartTooltip } from "@/components/admin/charts/ChartTooltip";
import { KpiCard, NeedsAttentionCard } from "@/components/admin/KpiCard";
import {
  buildKpis,
  comparisonLabel,
  formatCompactMoney,
  formatCount,
  mediumDate,
  RANGE_OPTIONS,
  summarise,
  windowSlices,
  type DailyPoint,
  type KpiKey,
  type NeedsAttention,
  type RangeOption,
  type RepeatCustomers,
} from "@/components/admin/metrics";
import { cn, formatPrice } from "@/lib/utils";

/**
 * The four figures that get a comparison card. Gross revenue and refunds sit in
 * the strip under the chart instead — they are context, not headline.
 */
const CARD_KEYS: KpiKey[] = ["paidRevenue", "orders", "averageOrderValue", "units"];

/**
 * KPI row + revenue/orders trend, sharing one range switch.
 *
 * The server sends 90 days plus the 90 before it; changing the range slices
 * that history in the browser and recomputes the deltas, so there is no
 * refetch and no loading state.
 */
export function RevenueTrendCard({
  series,
  previousSeries,
  repeatCustomers,
  needsAttention,
  defaultRange = 30,
}: {
  series: DailyPoint[];
  previousSeries: DailyPoint[];
  repeatCustomers: RepeatCustomers;
  needsAttention: NeedsAttention;
  defaultRange?: RangeOption;
}) {
  const [range, setRange] = useState<RangeOption>(defaultRange);

  const { current, previous } = useMemo(
    () => windowSlices(series, previousSeries, range),
    [series, previousSeries, range],
  );

  const totals = useMemo(() => summarise(current), [current]);
  const previousTotals = useMemo(() => summarise(previous), [previous]);
  const kpis = useMemo(() => buildKpis(totals, previousTotals), [totals, previousTotals]);
  const comparison = comparisonLabel(range);

  const cards = CARD_KEYS.map((key) => kpis.find((kpi) => kpi.key === key)).filter(
    (kpi): kpi is NonNullable<typeof kpi> => Boolean(kpi),
  );

  const hasActivity = current.some((point) => point.revenue > 0 || point.orders > 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="tnum text-[0.8125rem] text-fg-muted">
          {mediumDate(current[0]?.date ?? new Date())} —{" "}
          {mediumDate(current[current.length - 1]?.date ?? new Date())}
        </p>

        <div
          role="group"
          aria-label="Reporting window"
          className="inline-flex items-center gap-1 rounded-full border border-line p-1"
        >
          {RANGE_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRange(option)}
              aria-pressed={range === option}
              className={cn(
                "focus-brass tnum rounded-full px-3 py-1 text-[0.75rem] font-medium transition-colors duration-150",
                range === option
                  ? "bg-brass-400/12 text-brass-200"
                  : "text-fg-subtle hover:text-fg",
              )}
            >
              {option} days
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {cards.map((kpi) => (
          <KpiCard key={kpi.key} kpi={kpi} window={range} comparison={comparison} />
        ))}
        <NeedsAttentionCard
          pendingOrders={needsAttention.pendingOrders}
          failedPayments={totals.failedPayments}
          windowDays={range}
        />
      </div>

      <section className="rounded-lg border border-line bg-ink-850">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5 md:px-5">
          <div>
            <h2 className="font-serif text-[1.0625rem] leading-snug font-medium text-[#f4f5f8]">
              Revenue and orders by day
            </h2>
            <p className="mt-1 text-[0.8125rem] text-fg-subtle">
              Gross order value and order count, last {range} days, cancellations excluded.
            </p>
          </div>

          <ChartLegend
            items={[
              { label: "Revenue", colour: CHART.brass },
              { label: "7-day average", colour: CHART.brassLight, dashed: true },
              { label: "Orders", colour: CHART.neutral },
            ]}
          />
        </div>

        <div className="px-2 py-4 md:px-3">
          {hasActivity ? (
            <ChartFigure
              label={`Revenue and orders by day, last ${range} days`}
              caption="Bars are the number of orders placed each day, read against the right axis; the brass line is gross order value against the left axis, with its trailing seven-day mean. Cancelled orders are excluded from both."
              columns={["Revenue", "7-day average", "Orders", "Units"]}
              rows={current.map((point) => ({
                key: mediumDate(point.date),
                cells: [
                  formatPrice(point.revenue),
                  formatPrice(point.rollingRevenue),
                  formatCount(point.orders),
                  formatCount(point.units),
                ],
              }))}
              captionClassName="px-2 md:px-3"
            >
              <div className="h-[240px] w-full md:h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={current} margin={CHART_MARGIN}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={28}
                      interval="preserveStartEnd"
                      tickMargin={10}
                    />
                    <YAxis
                      yAxisId="revenue"
                      tickLine={false}
                      axisLine={false}
                      width={52}
                      tickFormatter={(value: number) => formatCompactMoney(value)}
                    />
                    <YAxis
                      yAxisId="orders"
                      orientation="right"
                      tickLine={false}
                      axisLine={false}
                      width={30}
                      allowDecimals={false}
                      tickFormatter={(value: number) => formatCount(value)}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.03)" }}
                      content={({ active, payload }) => {
                        const point = payload?.[0]?.payload as DailyPoint | undefined;
                        if (!active || !point) return null;
                        return (
                          <ChartTooltip
                            title={mediumDate(point.date)}
                            rows={[
                              {
                                label: "Revenue",
                                value: formatPrice(point.revenue),
                                colour: CHART.brass,
                              },
                              {
                                label: "7-day avg",
                                value: formatPrice(point.rollingRevenue),
                                colour: CHART.brassLight,
                              },
                              {
                                label: "Orders",
                                value: formatCount(point.orders),
                                colour: CHART.neutral,
                              },
                              { label: "Units", value: formatCount(point.units) },
                            ]}
                          />
                        );
                      }}
                    />
                    <Bar
                      yAxisId="orders"
                      dataKey="orders"
                      name="Orders"
                      fill={CHART.neutral}
                      radius={[2, 2, 0, 0]}
                      maxBarSize={range > 30 ? 8 : 18}
                      isAnimationActive={false}
                    />
                    <Line
                      yAxisId="revenue"
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke={CHART.brass}
                      strokeWidth={1.75}
                      dot={false}
                      activeDot={{
                        r: 3,
                        fill: CHART.brass,
                        stroke: CHART.surface,
                        strokeWidth: 2,
                      }}
                      isAnimationActive={false}
                    />
                    <Line
                      yAxisId="revenue"
                      type="monotone"
                      dataKey="rollingRevenue"
                      name="7-day average"
                      stroke={CHART.brassLight}
                      strokeWidth={1.25}
                      strokeDasharray="4 3"
                      dot={false}
                      activeDot={false}
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </ChartFigure>
          ) : (
            <p className="px-3 py-16 text-center text-[0.875rem] text-fg-subtle">
              No orders were placed in the last {range} days.
            </p>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
          <Figure
            label="Gross revenue"
            value={formatPrice(totals.grossRevenue)}
            hint={`Order value booked, last ${range} days`}
          />
          <Figure
            label="Refunded"
            value={formatPrice(totals.refunds)}
            hint={`Payments refunded, last ${range} days`}
          />
          <Figure
            label="Repeat rate"
            value={`${Math.round(repeatCustomers.rate * 100)}%`}
            hint={`${repeatCustomers.repeat} of ${repeatCustomers.customers} buyers ordered more than once, last ${repeatCustomers.windowDays} days`}
          />
          <Figure
            label="Busiest day"
            value={busiestDay(current)}
            hint="Highest single-day revenue in the window"
          />
        </dl>
      </section>
    </div>
  );
}

function busiestDay(points: DailyPoint[]): string {
  const best = points.reduce<DailyPoint | null>(
    (top, point) => (!top || point.revenue > top.revenue ? point : top),
    null,
  );
  if (!best || best.revenue === 0) return "—";
  return `${best.label} · ${formatPrice(best.revenue)}`;
}

function Figure({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-ink-850 px-4 py-3.5 md:px-5">
      <dt className="eyebrow-muted">{label}</dt>
      <dd className="tnum mt-1.5 text-[0.9375rem] font-medium text-fg">{value}</dd>
      {hint && <p className="mt-1 text-[0.6875rem] leading-relaxed text-fg-subtle">{hint}</p>}
    </div>
  );
}
