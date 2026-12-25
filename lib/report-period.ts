export const periods = {
  all: "All Time",
  today: "Today",
  "7": "Last 7 Days",
  "30": "Last 30 Days",
  "90": "Last 90 Days",
  custom: "Custom Range",
};
export type ReportParams = Record<string, string | string[] | undefined>;
export type Period = ReturnType<typeof reportPeriod>;

const day = 86400000;
const formatters = new Map<string, Intl.DateTimeFormat>();
export function calendarDate(date: Date, zone: string) {
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("sv-SE", {
      timeZone: zone,
      dateStyle: "short",
    });
    formatters.set(zone, formatter);
  }
  return formatter.format(date);
}

export function shiftDate(key: string, offset: number) {
  return new Date(Date.parse(key) + offset * day).toISOString().slice(0, 10);
}

export function dateLabel(key: string) {
  return new Date(key).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Search for the first instant of the local calendar day, even across offset changes.
function boundary(key: string, zone: string) {
  let low = Date.parse(key) - day,
    high = low + day * 2;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (calendarDate(new Date(mid), zone) < key) low = mid + 1;
    else high = mid;
  }
  return new Date(low);
}
function valid(value: ReportParams[string]): value is string {
  return (
    typeof value === "string" &&
    /^[1-9]\d{3}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    shiftDate(value, 0) === value
  );
}
export function reportPeriod(
  params: ReportParams,
  now = new Date(),
  zone = process.env.BUSINESS_TIMEZONE ||
    process.env.BUSINESS_TIME_ZONE ||
    "Europe/London",
) {
  const today = calendarDate(now, zone);
  const presets = (["today", "7", "30", "90"] as const).map((key) => ({
    key,
    label: periods[key],
    from: shiftDate(today, key === "today" ? 0 : 1 - Number(key)),
    to: today,
  }));
  const range = params.range ?? (params.from || params.to ? "custom" : "all");
  if (typeof range !== "string" || !Object.hasOwn(periods, range)) return null;
  let from = presets.find((p) => p.key === range)?.from,
    to = today;
  if (range === "custom") {
    if (
      !valid(params.from) ||
      !valid(params.to) ||
      params.from > params.to ||
      params.to > today
    )
      return null;
    from = params.from;
    to = params.to;
  }
  const query = from ? new URLSearchParams({ from, to }).toString() : "";
  return {
    range,
    today,
    from,
    to,
    zone,
    query,
    presets,
    label: from
      ? dateLabel(from) + " – " + dateLabel(to)
      : "All Time · through " + dateLabel(today),
    createdAt: {
      gte: from ? boundary(from, zone) : undefined,
      lt: boundary(shiftDate(to, 1), zone),
    },
  };
}
export function trend(
  period: NonNullable<Period>,
  days: Map<string, { orders: number; pence: number }>,
) {
  const from = period.from ?? [...days.keys()].sort()[0] ?? period.to;
  const length = 1 + (Date.parse(period.to) - Date.parse(from)) / day;
  const width = length <= 31 ? 1 : length <= 180 ? 7 : Math.ceil(length / 24);
  const series = Array.from(
    { length: Math.ceil(length / width) },
    (_, index) => {
      const first = shiftDate(from, index * width);
      const last = shiftDate(
        first,
        Math.min(width, length - index * width) - 1,
      );
      return {
        label: dateLabel(first) + (width > 1 ? " – " + dateLabel(last) : ""),
        orders: 0,
        revenue: 0,
      };
    },
  );
  for (const [key, totals] of days) {
    const point =
      series[Math.floor((Date.parse(key) - Date.parse(from)) / day / width)];
    point.orders += totals.orders;
    point.revenue += totals.pence / 100;
  }
  return series;
}
