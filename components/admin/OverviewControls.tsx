"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ComposedChart,
  Bar,
  Line,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { CalendarDays } from "lucide-react";
import { BookPerformance } from "./BookPerformance";
import { CoverThumb } from "./CoverThumb";
import { formatPrice } from "@/lib/utils";
import type { getAdminAnalytics } from "@/lib/analytics";
import type { Period } from "@/lib/report-period";
import s from "./Overview.module.css";
type Report = Awaited<ReturnType<typeof getAdminAnalytics>>;

export function RangePicker({ period: p }: { period: NonNullable<Period> }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [value, setValue] = useState(
    p.presets.find((item) => item.from === p.from && item.to === p.to)?.label ??
      (p.from ? "Custom Range" : "All Time"),
  );
  const [from, setFrom] = useState(p.from ?? p.today);
  const move = (query: string) => start(() => router.push("/admin" + query));
  return (
    <form className={s.range} method="get" action="/admin">
      <label>
        <CalendarDays size={17} />
        <select
          disabled={pending}
          aria-label="Date range"
          value={value}
          onChange={(e) => {
            const name = e.target.value;
            setValue(name);
            const selected = p.presets.find((item) => item.label === name);
            if (name !== "Custom Range")
              move(
                selected ? "?from=" + selected.from + "&to=" + selected.to : "",
              );
          }}
        >
          {[
            "All Time",
            ...p.presets.map((item) => item.label),
            "Custom Range",
          ].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      {value === "Custom Range" && (
        <>
          <label>
            From
            <input
              type="date"
              required
              name="from"
              max={p.today}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            To
            <input
              type="date"
              required
              name="to"
              min={from}
              max={p.today}
              defaultValue={p.to}
            />
          </label>
          <button className={s.gold}>Apply</button>
        </>
      )}
      {pending && <span role="status">Updating…</span>}
    </form>
  );
}

export function Ranking({ books }: { books: Report["ranking"] }) {
  const [selected, select] = useState("");
  return (
    <>
      {books.map((b) => (
        <button
          key={b.id}
          type="button"
          className={s.title}
          onClick={() => select(b.id)}
        >
          <CoverThumb {...b} width="w-10" />
          <span>
            <strong>{b.title}</strong>
            <small>{b.author}</small>
          </span>
          <span>
            {b.orders} {b.orders === 1 ? "order" : "orders"}
            <small>
              {b.units} units · {formatPrice(b.pence / 100)}
            </small>
          </span>
        </button>
      ))}
      {!books.length && <p>No books ordered in this range.</p>}
      {selected && (
        <BookPerformance bookId={selected} onClose={() => select("")} />
      )}
    </>
  );
}

export function Trend({ series }: { series: Report["series"] }) {
  return (
    <>
      <div style={{ height: 215, minWidth: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="#e3e9f0" />
            <XAxis
              dataKey="label"
              tickFormatter={(label) => label.split(" – ")[0]}
              tick={{ fontSize: 11 }}
              minTickGap={24}
            />
            <YAxis width={36} allowDecimals={false} tick={{ fontSize: 11 }} />
            <YAxis
              width={60}
              yAxisId="money"
              orientation="right"
              tick={{ fontSize: 11 }}
              tickFormatter={(n) =>
                "£" + n.toLocaleString("en-GB", { notation: "compact" })
              }
            />
            <Tooltip
              formatter={(value, name) =>
                name === "Revenue" ? formatPrice(Number(value)) : String(value)
              }
            />
            <Bar
              dataKey="orders"
              name="Orders"
              fill="#457ab7"
              maxBarSize={40}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
            <Line
              dataKey="revenue"
              name="Revenue"
              yAxisId="money"
              stroke="#d78d13"
              strokeWidth={3}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary>Chart values</summary>
        {series.map((point) => (
          <div className={s.row} key={point.label}>
            <span>{point.label}</span>
            <span>
              {point.orders} orders · {formatPrice(point.revenue)}
            </span>
          </div>
        ))}
      </details>
    </>
  );
}
