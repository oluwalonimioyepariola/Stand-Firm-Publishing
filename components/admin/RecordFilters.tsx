"use client";
import { useState } from "react";
import { CalendarDays, Search } from "lucide-react";
import type { period } from "./recordDates";
import s from "./Records.module.css";

export function RecordFilters({
  range,
  query,
  children,
  placeholder,
  path,
}: {
  range: ReturnType<typeof period>;
  query: string;
  children: React.ReactNode;
  placeholder: string;
  path: string;
}) {
  const { presets, from, to } = range;
  const match = presets.find((p) => p.from === from && p.to === to);
  const [label, setLabel] = useState(
    match?.label || (from || to ? "Custom Range" : "All Time"),
  );
  const selected = presets.find((p) => p.label === label);
  return (
    <form className={s.filters} action={path} method="get">
      <label className={s.search}>
        <Search size={17} aria-hidden />
        <input
          name="q"
          aria-label="Search records"
          type="search"
          placeholder={placeholder}
          defaultValue={query}
          maxLength={160}
        />
      </label>
      {children}
      <label className={s.icon}>
        <CalendarDays size={16} aria-hidden />
        <select
          aria-label="Date range"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        >
          {["All Time", ...presets.map((p) => p.label), "Custom Range"].map(
            (p) => (
              <option key={p}>{p}</option>
            ),
          )}
        </select>
      </label>
      {label === "Custom Range" ? (
        <>
          <label>
            From
            <input type="date" name="from" defaultValue={from} required />
          </label>
          <label>
            To
            <input type="date" name="to" defaultValue={to} required />
          </label>
        </>
      ) : selected ? (
        <>
          <input type="hidden" name="from" value={selected.from} />
          <input type="hidden" name="to" value={selected.to} />
        </>
      ) : null}
      <button type="submit">Apply</button>
      <a href={path}>Clear</a>
    </form>
  );
}
