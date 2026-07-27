import type { OrderFormat, OrderStatus, PaymentStatus } from "@prisma/client";

/**
 * Types + pure maths for the admin analytics.
 *
 * This module has no Prisma, React or browser dependency on purpose: the
 * server aggregation in `lib/analytics.ts` and the client chart islands in
 * `components/admin/**` both need the same shapes and the same arithmetic, and
 * neither should drag the database client into a browser bundle.
 *
 * Every date is an ISO string so an analytics object can cross the
 * server/client boundary without a serialisation step.
 */

/** Titles below this many copies are flagged. */
export const LOW_STOCK_THRESHOLD = 10;

/** Ranges offered by the dashboard's range switch. */
export const RANGE_OPTIONS = [7, 30, 90] as const;
export type RangeOption = (typeof RANGE_OPTIONS)[number];

/** The widest window the dashboard asks for — everything else is a slice of it. */
export const MAX_RANGE: RangeOption = 90;

/** The default window: what the dashboard opens on and what the KPI labels name. */
export const DEFAULT_RANGE: RangeOption = 30;

/** How far back the new-customers chart looks, in whole weeks. */
export const NEW_CUSTOMER_WEEKS = 12;

/* ────────────────────────────────────────────────────────────────────────────
   Series
   ──────────────────────────────────────────────────────────────────────── */

export type DailyPoint = {
  /** `yyyy-mm-dd`, server-local. */
  date: string;
  /** Short axis label, e.g. `12 Jul`. */
  label: string;
  /** Gross order value booked that day (every order, any status). */
  revenue: number;
  /** Value of payments that settled that day. */
  paidRevenue: number;
  orders: number;
  units: number;
  newCustomers: number;
  refunds: number;
  /** Payments that failed that day. */
  failedPayments: number;
  /** Trailing 7-day mean of `revenue`. */
  rollingRevenue: number;
};

export type PeriodTotals = {
  grossRevenue: number;
  paidRevenue: number;
  orders: number;
  units: number;
  newCustomers: number;
  refunds: number;
  /** Count, not value — a failed payment collected nothing. */
  failedPayments: number;
  averageOrderValue: number;
};

export const EMPTY_TOTALS: PeriodTotals = {
  grossRevenue: 0,
  paidRevenue: 0,
  orders: 0,
  units: 0,
  newCustomers: 0,
  refunds: 0,
  failedPayments: 0,
  averageOrderValue: 0,
};

export type KpiKey =
  | "grossRevenue"
  | "paidRevenue"
  | "orders"
  | "averageOrderValue"
  | "units"
  | "newCustomers"
  | "refunds";

export type Kpi = {
  key: KpiKey;
  label: string;
  value: number;
  previous: number;
  /** Fractional change vs the previous period. `null` when there is no base. */
  delta: number | null;
  format: "currency" | "number";
  /** Which direction of travel is good news — refunds read the other way. */
  goodDirection: "up" | "down";
};

/* ────────────────────────────────────────────────────────────────────────────
   Breakdowns
   ──────────────────────────────────────────────────────────────────────── */

export type Slice<T extends string> = {
  key: T;
  label: string;
  count: number;
  revenue: number;
};

export type OrderStatusSlice = Slice<OrderStatus>;
export type PaymentStatusSlice = Slice<PaymentStatus>;
export type FormatSlice = Slice<OrderFormat>;

export type WeekPoint = {
  /** ISO date of the Monday that opens the week. */
  weekStart: string;
  label: string;
  customers: number;
};

export type RepeatCustomers = {
  /** Distinct customers who ordered in the window. */
  customers: number;
  /** …of whom this many ordered more than once. */
  repeat: number;
  /** `repeat / customers`, 0 when nobody ordered. */
  rate: number;
  windowDays: number;
};

export type TitleStat = {
  bookId: string;
  title: string;
  slug: string;
  author: string;
  category: string;
  coverImage: string | null;
  units: number;
  revenue: number;
  orders: number;
  /** Units and revenue split by the format the line was bought in. */
  physicalUnits: number;
  digitalUnits: number;
  physicalRevenue: number;
  digitalRevenue: number;
  stock: number;
  lowStock: boolean;
};

/** Revenue rolled up by the book category each line item belongs to. */
export type CategoryStat = {
  category: string;
  revenue: number;
  units: number;
  /** Distinct orders containing at least one title from the category. */
  orders: number;
  /** How many catalogue titles sit in the category. */
  titles: number;
};

/**
 * Open work. Deliberately two different scopes, because they mean different
 * things: a pending order stays actionable however old it is, while a failed
 * payment older than the window is history, not a task.
 */
export type NeedsAttention = {
  /** Orders still `PENDING`, any age. */
  pendingOrders: number;
  /** Payments that failed inside the reporting window. */
  failedPayments: number;
  total: number;
  windowDays: number;
};

export type LowStockRow = {
  bookId: string;
  title: string;
  slug: string;
  author: string;
  coverImage: string | null;
  stock: number;
};

/* ────────────────────────────────────────────────────────────────────────────
   Rows
   ──────────────────────────────────────────────────────────────────────── */

export type AdminOrderRow = {
  id: string;
  status: OrderStatus;
  format: OrderFormat;
  totalAmount: number;
  createdAt: string;
  /** Whole days since the order was placed. */
  ageDays: number;
  digitalSentAt: string | null;
  trackingNumber: string | null;
  customerName: string | null;
  customerEmail: string;
  itemCount: number;
  titles: string[];
  paymentStatus: PaymentStatus | null;
};

export type AdminOrderItem = {
  id: string;
  bookId: string;
  title: string;
  slug: string;
  author: string;
  coverImage: string | null;
  /** Null until the admin uploads the ebook file to the book record. */
  digitalFileUrl: string | null;
  quantity: number;
  price: number;
  format: OrderFormat;
};

export type AdminOrderDetail = AdminOrderRow & {
  userId: string;
  customerImage: string | null;
  adminComment: string | null;
  updatedAt: string;
  shipping: {
    name: string | null;
    email: string;
    line1: string | null;
    line2: string | null;
    city: string | null;
    county: string | null;
    postcode: string | null;
    country: string | null;
  };
  items: AdminOrderItem[];
  payment: {
    id: string;
    status: PaymentStatus;
    amount: number;
    createdAt: string;
    stripePaymentId: string | null;
    stripeSessionId: string | null;
  } | null;
};

export type AdminPaymentRow = {
  id: string;
  orderId: string;
  status: PaymentStatus;
  amount: number;
  createdAt: string;
  reference: string | null;
  customerName: string | null;
  customerEmail: string;
  format: OrderFormat | null;
  orderStatus: OrderStatus | null;
};

export type AdminCustomerRow = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  createdAt: string;
  orders: number;
  revenue: number;
  paidRevenue: number;
  firstOrderAt: string | null;
  lastOrderAt: string | null;
  /** Matches `ADMIN_EMAIL`. Resolved on the server — the env var never ships. */
  isAdmin: boolean;
};

/* ────────────────────────────────────────────────────────────────────────────
   The analytics object
   ──────────────────────────────────────────────────────────────────────── */

export type AdminAnalytics = {
  /** ISO timestamp the figures were computed at. */
  generatedAt: string;
  /** Length of the reporting window in days. */
  windowDays: number;
  /** First and last day of the window, `yyyy-mm-dd`. */
  windowStart: string;
  windowEnd: string;
  /** True when the numbers are deterministic preview data, not the database. */
  isPreview: boolean;

  totals: PeriodTotals;
  previousTotals: PeriodTotals;
  kpis: Kpi[];

  /** `windowDays` points, oldest first. */
  series: DailyPoint[];
  /** The equal-length window immediately before `series`, oldest first. */
  previousSeries: DailyPoint[];

  ordersByStatus: OrderStatusSlice[];
  paymentsByStatus: PaymentStatusSlice[];
  formatSplit: FormatSlice[];

  /** Every catalogue title with its window figures, richest first. */
  titleStats: TitleStat[];
  topTitlesByRevenue: TitleStat[];
  topTitlesByUnits: TitleStat[];
  categories: CategoryStat[];

  /** `NEW_CUSTOMER_WEEKS` points, oldest first. */
  newCustomersByWeek: WeekPoint[];
  repeatCustomers: RepeatCustomers;
  needsAttention: NeedsAttention;

  recentOrders: AdminOrderRow[];
  recentPayments: AdminPaymentRow[];

  fulfilment: {
    awaitingAction: AdminOrderRow[];
    digitalNotSent: AdminOrderRow[];
    lowStock: LowStockRow[];
  };

  catalogue: {
    titles: number;
    customers: number;
    allTimeOrders: number;
  };
};

/* ────────────────────────────────────────────────────────────────────────────
   Labels
   ──────────────────────────────────────────────────────────────────────── */

export const ORDER_STATUSES: OrderStatus[] = [
  "PENDING",
  "PROCESSING",
  "DELIVERED",
  "CANCELLED",
];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  "PAID",
  "PENDING",
  "REFUNDED",
  "FAILED",
];

export const ORDER_FORMATS: OrderFormat[] = ["PHYSICAL", "DIGITAL"];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

export const ORDER_FORMAT_LABEL: Record<OrderFormat, string> = {
  PHYSICAL: "Physical",
  DIGITAL: "Digital",
};

type BadgeTone = "ok" | "warn" | "info" | "bad" | "quiet" | "outline";

export function orderStatusTone(status: OrderStatus): BadgeTone {
  switch (status) {
    case "DELIVERED":
      return "ok";
    case "PROCESSING":
      return "info";
    case "PENDING":
      return "warn";
    case "CANCELLED":
      return "bad";
  }
}

export function paymentStatusTone(status: PaymentStatus): BadgeTone {
  switch (status) {
    case "PAID":
      return "ok";
    case "PENDING":
      return "warn";
    case "REFUNDED":
      return "info";
    case "FAILED":
      return "bad";
  }
}

export function formatTone(format: OrderFormat): BadgeTone {
  return format === "DIGITAL" ? "info" : "quiet";
}

/* ────────────────────────────────────────────────────────────────────────────
   Dates
   ──────────────────────────────────────────────────────────────────────── */

const MS_PER_DAY = 86_400_000;

/** `yyyy-mm-dd` in server-local time. */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parses `yyyy-mm-dd` back to a local midnight Date (no timezone drift). */
export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Monday of the week containing `date`. */
export function startOfWeek(date: Date): Date {
  const day = date.getDay();
  const back = (day + 6) % 7;
  return addDays(startOfDay(date), -back);
}

const DAY_MONTH = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const DAY_MONTH_YEAR = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** `12 Jul` — for axes and dense table cells. */
export function shortDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return DAY_MONTH.format(date);
}

/** `12 Jul 2026`. */
export function mediumDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return DAY_MONTH_YEAR.format(date);
}

export function daysBetween(from: Date | string, to: Date | string): number {
  const a = startOfDay(typeof from === "string" ? new Date(from) : from).getTime();
  const b = startOfDay(typeof to === "string" ? new Date(to) : to).getTime();
  return Math.max(0, Math.round((b - a) / MS_PER_DAY));
}

/* ────────────────────────────────────────────────────────────────────────────
   Numbers
   ──────────────────────────────────────────────────────────────────────── */

const INTEGER = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });

export function formatCount(value: number): string {
  return INTEGER.format(value);
}

/** £1.2k / £940 — axis ticks only; tables always use `formatPrice`. */
export function formatCompactMoney(value: number): string {
  if (Math.abs(value) >= 1000) {
    const k = value / 1000;
    return `£${k.toFixed(k >= 10 ? 0 : 1)}k`;
  }
  return `£${Math.round(value)}`;
}

export function formatDelta(delta: number): string {
  const pct = delta * 100;
  const rounded = Math.abs(pct) >= 100 ? Math.round(pct) : Math.round(pct * 10) / 10;
  return `${rounded > 0 ? "+" : rounded < 0 ? "−" : ""}${Math.abs(rounded)}%`;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Fractional change, `null` when the base period was empty. */
export function deltaOf(value: number, previous: number): number | null {
  if (previous === 0) return value === 0 ? 0 : null;
  return (value - previous) / previous;
}

/* ────────────────────────────────────────────────────────────────────────────
   Aggregation
   ──────────────────────────────────────────────────────────────────────── */

export function summarise(points: readonly DailyPoint[]): PeriodTotals {
  const totals = points.reduce<PeriodTotals>(
    (acc, point) => ({
      grossRevenue: acc.grossRevenue + point.revenue,
      paidRevenue: acc.paidRevenue + point.paidRevenue,
      orders: acc.orders + point.orders,
      units: acc.units + point.units,
      newCustomers: acc.newCustomers + point.newCustomers,
      refunds: acc.refunds + point.refunds,
      failedPayments: acc.failedPayments + point.failedPayments,
      averageOrderValue: 0,
    }),
    { ...EMPTY_TOTALS },
  );

  return {
    grossRevenue: round2(totals.grossRevenue),
    paidRevenue: round2(totals.paidRevenue),
    orders: totals.orders,
    units: totals.units,
    newCustomers: totals.newCustomers,
    refunds: round2(totals.refunds),
    failedPayments: totals.failedPayments,
    averageOrderValue: totals.orders ? round2(totals.grossRevenue / totals.orders) : 0,
  };
}

const KPI_SHAPE: {
  key: KpiKey;
  label: string;
  format: Kpi["format"];
  goodDirection: Kpi["goodDirection"];
}[] = [
  { key: "grossRevenue", label: "Gross revenue", format: "currency", goodDirection: "up" },
  { key: "paidRevenue", label: "Paid revenue", format: "currency", goodDirection: "up" },
  { key: "orders", label: "Orders", format: "number", goodDirection: "up" },
  {
    key: "averageOrderValue",
    label: "Average order",
    format: "currency",
    goodDirection: "up",
  },
  { key: "units", label: "Units sold", format: "number", goodDirection: "up" },
  { key: "newCustomers", label: "New customers", format: "number", goodDirection: "up" },
  { key: "refunds", label: "Refunded", format: "currency", goodDirection: "down" },
];

export function buildKpis(current: PeriodTotals, previous: PeriodTotals): Kpi[] {
  return KPI_SHAPE.map(({ key, label, format, goodDirection }) => {
    const value = current[key];
    const base = previous[key];
    return {
      key,
      label,
      value,
      previous: base,
      delta: deltaOf(value, base),
      format,
      goodDirection,
    };
  });
}

/** Adds the trailing 7-day mean of `revenue` to a chronological series. */
export function withRolling(points: Omit<DailyPoint, "rollingRevenue">[]): DailyPoint[] {
  return points.map((point, index) => {
    const from = Math.max(0, index - 6);
    const window = points.slice(from, index + 1);
    const mean = window.reduce((sum, p) => sum + p.revenue, 0) / window.length;
    return { ...point, rollingRevenue: round2(mean) };
  });
}

/**
 * Splits a 2×`MAX_RANGE` history into the selected window and the equal-length
 * window before it, so the dashboard can move between 7/30/90 days without a
 * round trip.
 */
export function windowSlices(
  series: readonly DailyPoint[],
  previousSeries: readonly DailyPoint[],
  range: number,
): { current: DailyPoint[]; previous: DailyPoint[] } {
  const current = series.slice(-range);
  const overlap = series.length - range;
  const previous =
    overlap >= range
      ? series.slice(series.length - range * 2, series.length - range)
      : [...previousSeries, ...series.slice(0, overlap)].slice(-range);

  return { current, previous };
}

/** "vs previous 30 days" — the comparison must always be named. */
export function comparisonLabel(range: number): string {
  return `vs previous ${range} days`;
}

/** "last 30 days" — the window must always be named too. */
export function windowLabel(range: number): string {
  return `Last ${range} days`;
}

/** Whole-percent share of a total, guarding the empty case. */
export function share(value: number, total: number): number {
  if (total <= 0) return 0;
  return value / total;
}

export function formatPercent(fraction: number, digits = 0): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

/**
 * True when there is genuinely nothing to show — no orders, no payments, no
 * catalogue. Used to swap the dashboard for a "no data yet" panel rather than
 * rendering a grid of zeroes that reads as breakage.
 */
export function isDashboardEmpty(analytics: AdminAnalytics): boolean {
  return (
    analytics.catalogue.allTimeOrders === 0 &&
    analytics.totals.orders === 0 &&
    analytics.recentOrders.length === 0 &&
    analytics.recentPayments.length === 0
  );
}
