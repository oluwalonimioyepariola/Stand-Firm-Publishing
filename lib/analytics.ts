import type { OrderFormat, OrderStatus, PaymentStatus } from "@prisma/client";

import { PREVIEW_BOOKS, PREVIEW_ENABLED } from "@/lib/fixtures";
import { prisma } from "@/lib/prisma";
import {
  addDays,
  buildKpis,
  dayKey,
  daysBetween,
  LOW_STOCK_THRESHOLD,
  MAX_RANGE,
  NEW_CUSTOMER_WEEKS,
  ORDER_FORMATS,
  ORDER_FORMAT_LABEL,
  ORDER_STATUSES,
  ORDER_STATUS_LABEL,
  PAYMENT_STATUSES,
  PAYMENT_STATUS_LABEL,
  round2,
  shortDate,
  startOfDay,
  startOfWeek,
  summarise,
  withRolling,
  type AdminAnalytics,
  type AdminCustomerRow,
  type AdminOrderDetail,
  type AdminOrderRow,
  type AdminPaymentRow,
  type CategoryStat,
  type DailyPoint,
  type FormatSlice,
  type LowStockRow,
  type OrderStatusSlice,
  type PaymentStatusSlice,
  type TitleStat,
  type WeekPoint,
} from "@/components/admin/metrics";

export type {
  AdminAnalytics,
  AdminCustomerRow,
  AdminOrderDetail,
  AdminOrderItem,
  AdminOrderRow,
  AdminPaymentRow,
  CategoryStat,
  DailyPoint,
  FormatSlice,
  Kpi,
  LowStockRow,
  NeedsAttention,
  OrderStatusSlice,
  PaymentStatusSlice,
  PeriodTotals,
  RepeatCustomers,
  TitleStat,
  WeekPoint,
} from "@/components/admin/metrics";

/* ════════════════════════════════════════════════════════════════════════════
   Admin reads.

   Same contract as `lib/queries.ts`: every read is wrapped, a database failure
   degrades to an empty result instead of a 500, and when `SFP_PREVIEW_DATA=1`
   an empty or failed read falls back to deterministic preview data so the admin
   area can be designed and screenshotted without Neon.

   Money is GBP pounds as floats throughout — the schema stores it that way.
   ════════════════════════════════════════════════════════════════════════════ */

async function safe<T>(run: () => Promise<T>, fallback: T, previewValue?: T): Promise<T> {
  try {
    const result = await run();
    const empty = result == null || (Array.isArray(result) && result.length === 0);
    if (empty && PREVIEW_ENABLED && previewValue !== undefined) return previewValue;
    return result;
  } catch {
    if (PREVIEW_ENABLED && previewValue !== undefined) return previewValue;
    return fallback;
  }
}

/* ────────────────────────────────────────────────────────────────────────────
   Row shapes read from the database. Kept narrow so the aggregation below can
   be fed either Prisma rows or preview rows.
   ──────────────────────────────────────────────────────────────────────── */

type RawOrderItem = {
  id: string;
  bookId: string;
  quantity: number;
  price: number;
  format: OrderFormat;
};

type RawOrder = {
  id: string;
  userId: string;
  status: OrderStatus;
  format: OrderFormat;
  totalAmount: number;
  createdAt: Date;
  updatedAt: Date;
  digitalSentAt: Date | null;
  trackingNumber: string | null;
  adminComment: string | null;
  shippingName: string | null;
  shippingEmail: string;
  shippingLine1: string | null;
  shippingLine2: string | null;
  shippingCity: string | null;
  shippingCounty: string | null;
  shippingPostcode: string | null;
  shippingCountry: string | null;
  user: { id: string; name: string | null; email: string; image: string | null } | null;
  payment: {
    id: string;
    status: PaymentStatus;
    amount: number;
    createdAt: Date;
    stripePaymentId: string | null;
    stripeSessionId: string | null;
  } | null;
  items: RawOrderItem[];
};

type RawBook = {
  id: string;
  title: string;
  slug: string;
  author: string;
  category: string;
  coverImage: string;
  digitalFileUrl: string | null;
  stock: number;
  hasPhysical: boolean;
};

const BOOK_SELECT = {
  id: true,
  title: true,
  slug: true,
  author: true,
  category: true,
  coverImage: true,
  digitalFileUrl: true,
  stock: true,
  hasPhysical: true,
} as const;

type RawCustomer = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  createdAt: Date;
};

type RawPayment = {
  id: string;
  orderId: string;
  status: PaymentStatus;
  amount: number;
  createdAt: Date;
  stripePaymentId: string | null;
  order: {
    format: OrderFormat;
    status: OrderStatus;
    shippingEmail: string;
    user: { name: string | null; email: string } | null;
  } | null;
};

type AnalyticsSource = {
  /** Orders created inside the window or the comparison window before it. */
  orders: RawOrder[];
  /** Payments created inside either window. */
  payments: RawPayment[];
  /** Open work, regardless of age. */
  actionable: RawOrder[];
  books: RawBook[];
  /** Accounts created inside either window. */
  customers: RawCustomer[];
  counts: {
    titles: number;
    customers: number;
    orders: number;
    /** Orders still `PENDING`, any age. */
    pendingOrders: number;
  };
};

const ORDER_SELECT = {
  id: true,
  userId: true,
  status: true,
  format: true,
  totalAmount: true,
  createdAt: true,
  updatedAt: true,
  digitalSentAt: true,
  trackingNumber: true,
  adminComment: true,
  shippingName: true,
  shippingEmail: true,
  shippingLine1: true,
  shippingLine2: true,
  shippingCity: true,
  shippingCounty: true,
  shippingPostcode: true,
  shippingCountry: true,
  user: { select: { id: true, name: true, email: true, image: true } },
  payment: {
    select: {
      id: true,
      status: true,
      amount: true,
      createdAt: true,
      stripePaymentId: true,
      stripeSessionId: true,
    },
  },
  items: { select: { id: true, bookId: true, quantity: true, price: true, format: true } },
} as const;

/* ════════════════════════════════════════════════════════════════════════════
   Deterministic preview data

   Seeded — never `Math.random()` — so a screenshot taken twice looks the same.
   One synthetic dataset backs every admin screen, so the dashboard, the order
   list and the customer list agree with each other.
   ════════════════════════════════════════════════════════════════════════════ */

/** mulberry32: small, fast, well-distributed, and fully reproducible. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable cuid-shaped identifiers, so references look real in the UI. */
function fakeId(prefix: string, n: number): string {
  const scrambled = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  return `${prefix}${scrambled.toString(36).padStart(7, "0")}`;
}

const PREVIEW_CUSTOMERS: { name: string; email: string }[] = [
  { name: "Grace Adeyemi", email: "grace.adeyemi@example.com" },
  { name: "Daniel Whitfield", email: "d.whitfield@example.com" },
  { name: "Ruth Okonkwo", email: "ruth.okonkwo@example.com" },
  { name: "Samuel Baptiste", email: "sam.baptiste@example.com" },
  { name: "Hannah Mensah", email: "hannah.mensah@example.com" },
  { name: "Peter Ellingham", email: "p.ellingham@example.com" },
  { name: "Esther Nwosu", email: "esther.nwosu@example.com" },
  { name: "Joel Ferreira", email: "joel.ferreira@example.com" },
  { name: "Miriam Okoye", email: "miriam.okoye@example.com" },
  { name: "Caleb Thornton", email: "caleb.thornton@example.com" },
  { name: "Priscilla Adeoye", email: "p.adeoye@example.com" },
  { name: "Nathan Boateng", email: "nathan.boateng@example.com" },
  { name: "Deborah Ilesanmi", email: "deborah.i@example.com" },
  { name: "Simeon Carr", email: "simeon.carr@example.com" },
];

const PREVIEW_FIRST_NAMES = [
  "Abigail", "Ben", "Chidi", "Damaris", "Elijah", "Faith", "Gideon", "Helena",
  "Isaac", "Joanna", "Kwame", "Lydia", "Micah", "Naomi", "Obed", "Phoebe",
  "Rachel", "Silas", "Tabitha", "Uche", "Verity", "Wesley", "Yemi", "Zara",
];

const PREVIEW_SURNAMES = [
  "Ashworth", "Balogun", "Chambers", "Dansoh", "Edwards", "Fowler", "Gyamfi",
  "Harrington", "Ibrahim", "Jennings", "Kirkland", "Lawal", "Marchetti",
  "Nkemelu", "Ovenden", "Pemberton", "Quayle", "Rutherford", "Sowande", "Tindall",
];

/** Sun…Sat. Sundays are quiet, Fridays busy — a plausible retail rhythm. */
const WEEKDAY_WEIGHT = [0.62, 1.18, 1.06, 0.98, 1.12, 1.24, 0.8];

const PREVIEW_STOCK = [4, 41, 118, 9, 67];

const PREVIEW_CITIES: [string, string, string][] = [
  ["Leeds", "West Yorkshire", "LS1 4AP"],
  ["Croydon", "Greater London", "CR0 2RF"],
  ["Cardiff", "South Glamorgan", "CF10 2EQ"],
  ["Manchester", "Greater Manchester", "M4 1HN"],
  ["Aberdeen", "Aberdeenshire", "AB10 1XG"],
];

type PreviewDataset = {
  orders: RawOrder[];
  books: RawBook[];
  customers: RawCustomer[];
  payments: RawPayment[];
};

let previewCache: { key: string; data: PreviewDataset } | null = null;

function buildPreviewDataset(now: Date): PreviewDataset {
  const cacheKey = dayKey(now);
  if (previewCache?.key === cacheKey) return previewCache.data;

  const random = seeded(20260726);
  const today = startOfDay(now);
  /** Two full comparison windows plus a week of lead-in for the rolling mean. */
  const span = MAX_RANGE * 2 + 7;

  const books: RawBook[] = PREVIEW_BOOKS.slice(0, 5).map((book, index) => ({
    id: book.id,
    title: book.title,
    slug: book.slug,
    author: book.author,
    category: book.category,
    coverImage: book.coverImage,
    // Two preview titles are deliberately missing their file, so the
    // "not yet sent" path is visible in preview mode.
    digitalFileUrl: index % 3 === 2 ? null : `https://example.com/${book.slug}.pdf`,
    stock: PREVIEW_STOCK[index] ?? 50,
    hasPhysical: true,
  }));

  /**
   * The regulars: long-standing accounts that order again and again. The
   * publisher's own account is one of them, so the customer list has something
   * to put the admin flag against in preview mode.
   */
  const people = [
    {
      name: "Andrew D. Umoren",
      email: process.env.ADMIN_EMAIL || "andrew@standfirmpublishing.co.uk",
    },
    ...PREVIEW_CUSTOMERS,
  ];

  const regulars: RawCustomer[] = people.map((person, index) => ({
    id: fakeId("cus", index + 1),
    name: person.name,
    email: person.email,
    image: null,
    createdAt: addDays(today, -(span + 34 + index * 19)),
  }));

  /**
   * …and the long tail of one-off buyers. Join dates are skewed towards the
   * present, which is what makes the new-customers-per-week chart look like a
   * growing list rather than noise.
   */
  const occasional: RawCustomer[] = Array.from({ length: 106 }, (_, index) => {
    const first = PREVIEW_FIRST_NAMES[(index * 7 + 3) % PREVIEW_FIRST_NAMES.length];
    const last = PREVIEW_SURNAMES[(index * 3 + 1) % PREVIEW_SURNAMES.length];
    const age = Math.floor((span + 120) * random() ** 1.2);
    return {
      id: fakeId("cus", 200 + index),
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${index}@example.com`,
      image: null,
      createdAt: addDays(today, -age),
    };
  });

  const customers = [...regulars, ...occasional].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );

  const orders: RawOrder[] = [];
  const payments: RawPayment[] = [];
  let sequence = 0;

  for (let back = span; back >= 0; back--) {
    const date = addDays(today, -back);
    const progress = 1 - back / span;
    // A gentle upward trend plus the weekly rhythm, then jitter.
    const expected =
      2.1 * (0.78 + progress * 0.55) * WEEKDAY_WEIGHT[date.getDay()] * (0.7 + random() * 0.65);
    const count = Math.floor(expected + random());

    // Nobody can order before they have an account.
    const eligible = customers.filter((candidate) => candidate.createdAt <= date);

    for (let i = 0; i < count; i++) {
      sequence += 1;
      // Just under half of all orders come from the regulars, which is what
      // produces a believable repeat-customer rate.
      const customer =
        random() < 0.34 || eligible.length === 0
          ? regulars[Math.floor(random() * regulars.length)]
          : eligible[Math.floor(random() * eligible.length)];

      const format: OrderFormat = random() < 0.63 ? "PHYSICAL" : "DIGITAL";
      const lineCount = random() < 0.74 ? 1 : 2;
      const chosen = new Set<number>();
      while (chosen.size < lineCount) chosen.add(Math.floor(random() * books.length));

      const items: RawOrderItem[] = [...chosen].map((bookIndex, line) => {
        const source = PREVIEW_BOOKS[bookIndex];
        const unit =
          format === "DIGITAL"
            ? // Free download; some readers add a gift.
              ([0, 0, 0, 3, 5][Math.floor(random() * 5)] ?? 0)
            : source.price;
        return {
          id: fakeId("cit", sequence * 10 + line),
          bookId: books[bookIndex].id,
          quantity: random() < 0.86 ? 1 : 2,
          price: round2(unit),
          format,
        };
      });

      const totalAmount = round2(
        items.reduce((sum, item) => sum + item.price * item.quantity, 0) +
          (format === "PHYSICAL" ? 3.5 : 0),
      );

      const roll = random();
      let status: OrderStatus;
      if (roll < 0.045) status = "CANCELLED";
      else if (back <= 2) status = roll < 0.6 ? "PENDING" : "PROCESSING";
      else if (back <= 6) status = roll < 0.3 ? "PROCESSING" : "DELIVERED";
      else status = roll < 0.06 ? "PROCESSING" : "DELIVERED";

      const hour = 8 + Math.floor(random() * 12);
      const createdAt = new Date(date);
      createdAt.setHours(hour, Math.floor(random() * 60), 0, 0);

      const paymentRoll = random();
      let paymentStatus: PaymentStatus;
      if (status === "CANCELLED") paymentStatus = paymentRoll < 0.55 ? "REFUNDED" : "FAILED";
      else if (status === "PENDING") paymentStatus = paymentRoll < 0.45 ? "PENDING" : "PAID";
      else if (paymentRoll < 0.03) paymentStatus = "REFUNDED";
      else paymentStatus = "PAID";

      const address = PREVIEW_CITIES[sequence % PREVIEW_CITIES.length];
      const id = fakeId("cor", sequence);
      const digitalSent =
        format === "DIGITAL" && status !== "CANCELLED" && !(back <= 3 && random() < 0.7)
          ? new Date(createdAt.getTime() + 1000 * 60 * 18)
          : null;

      const payment: RawOrder["payment"] = {
        id: fakeId("cpy", sequence),
        status: paymentStatus,
        amount: totalAmount,
        createdAt,
        stripePaymentId: `pi_3P${fakeId("", sequence).toUpperCase()}Kq2eZ`,
        stripeSessionId: `cs_test_${fakeId("", sequence + 991)}`,
      };

      const order: RawOrder = {
        id,
        userId: customer.id,
        status,
        format,
        totalAmount,
        createdAt,
        updatedAt: createdAt,
        digitalSentAt: digitalSent,
        trackingNumber:
          format === "PHYSICAL" && status === "DELIVERED"
            ? `RM${`${9200000 + sequence}`.slice(0, 9)}GB`
            : null,
        adminComment: null,
        shippingName: format === "PHYSICAL" ? customer.name : null,
        shippingEmail: customer.email,
        shippingLine1: format === "PHYSICAL" ? `${1 + (sequence % 88)} Wesley Road` : null,
        shippingLine2: null,
        shippingCity: format === "PHYSICAL" ? address[0] : null,
        shippingCounty: format === "PHYSICAL" ? address[1] : null,
        shippingPostcode: format === "PHYSICAL" ? address[2] : null,
        shippingCountry: format === "PHYSICAL" ? "United Kingdom" : null,
        user: {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          image: null,
        },
        payment,
        items,
      };

      orders.push(order);
      payments.push({
        id: payment.id,
        orderId: order.id,
        status: payment.status,
        amount: payment.amount,
        createdAt: payment.createdAt,
        stripePaymentId: payment.stripePaymentId,
        order: {
          format,
          status,
          shippingEmail: customer.email,
          user: { name: customer.name, email: customer.email },
        },
      });
    }
  }

  orders.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  payments.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const data: PreviewDataset = { orders, books, customers, payments };
  previewCache = { key: cacheKey, data };
  return data;
}

function previewAnalyticsSource(now: Date, days: number): AnalyticsSource {
  const dataset = buildPreviewDataset(now);
  const from = addDays(startOfDay(now), -(days * 2 - 1));

  return {
    orders: dataset.orders.filter((order) => order.createdAt >= from),
    payments: dataset.payments.filter((payment) => payment.createdAt >= from),
    actionable: dataset.orders.filter(
      (order) =>
        order.status === "PENDING" ||
        order.status === "PROCESSING" ||
        (order.format === "DIGITAL" && order.digitalSentAt === null && order.status !== "CANCELLED"),
    ),
    books: dataset.books,
    customers: dataset.customers.filter((customer) => customer.createdAt >= from),
    counts: {
      titles: dataset.books.length,
      customers: dataset.customers.length,
      orders: dataset.orders.length,
      pendingOrders: dataset.orders.filter((order) => order.status === "PENDING").length,
    },
  };
}

/* ════════════════════════════════════════════════════════════════════════════
   Aggregation — pure, runs identically over Prisma rows and preview rows
   ════════════════════════════════════════════════════════════════════════════ */

/**
 * Cancelled orders are excluded from revenue, units and the order count: they
 * are not trade. They are still visible in `ordersByStatus` and in the tables.
 */
function isTrade(order: { status: OrderStatus }): boolean {
  return order.status !== "CANCELLED";
}

function orderRef(id: string): string {
  return id.slice(-6).toUpperCase();
}

function toOrderRow(order: RawOrder, now: Date): AdminOrderRow {
  return {
    id: order.id,
    status: order.status,
    format: order.format,
    totalAmount: order.totalAmount,
    createdAt: order.createdAt.toISOString(),
    ageDays: daysBetween(order.createdAt, now),
    digitalSentAt: order.digitalSentAt ? order.digitalSentAt.toISOString() : null,
    trackingNumber: order.trackingNumber,
    customerName: order.user?.name ?? order.shippingName ?? null,
    customerEmail: order.user?.email ?? order.shippingEmail,
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    titles: [],
    paymentStatus: order.payment?.status ?? null,
  };
}

function withTitles(
  row: AdminOrderRow,
  order: RawOrder,
  titleOf: Map<string, string>,
): AdminOrderRow {
  return {
    ...row,
    titles: order.items.map((item) => titleOf.get(item.bookId) ?? "Untitled"),
  };
}

function toPaymentRow(payment: RawPayment): AdminPaymentRow {
  return {
    id: payment.id,
    orderId: payment.orderId,
    status: payment.status,
    amount: payment.amount,
    createdAt: payment.createdAt.toISOString(),
    reference: payment.stripePaymentId,
    customerName: payment.order?.user?.name ?? null,
    customerEmail: payment.order?.user?.email ?? payment.order?.shippingEmail ?? "—",
    format: payment.order?.format ?? null,
    orderStatus: payment.order?.status ?? null,
  };
}

function aggregate(source: AnalyticsSource, days: number, now: Date, isPreview: boolean): AdminAnalytics {
  const windowEnd = startOfDay(now);
  const windowStart = addDays(windowEnd, -(days - 1));
  const comparisonStart = addDays(windowStart, -days);

  /* ── daily buckets across both windows ─────────────────────────────── */
  const buckets = new Map<string, Omit<DailyPoint, "rollingRevenue">>();
  const keys: string[] = [];
  for (let cursor = comparisonStart; cursor <= windowEnd; cursor = addDays(cursor, 1)) {
    const key = dayKey(cursor);
    keys.push(key);
    buckets.set(key, {
      date: key,
      label: shortDate(cursor),
      revenue: 0,
      paidRevenue: 0,
      orders: 0,
      units: 0,
      newCustomers: 0,
      refunds: 0,
      failedPayments: 0,
    });
  }

  for (const order of source.orders) {
    if (!isTrade(order)) continue;
    const bucket = buckets.get(dayKey(order.createdAt));
    if (!bucket) continue;
    bucket.revenue += order.totalAmount;
    bucket.orders += 1;
    bucket.units += order.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  for (const payment of source.payments) {
    const bucket = buckets.get(dayKey(payment.createdAt));
    if (!bucket) continue;
    if (payment.status === "PAID") bucket.paidRevenue += payment.amount;
    if (payment.status === "REFUNDED") bucket.refunds += payment.amount;
    if (payment.status === "FAILED") bucket.failedPayments += 1;
  }

  for (const customer of source.customers) {
    const bucket = buckets.get(dayKey(customer.createdAt));
    if (bucket) bucket.newCustomers += 1;
  }

  const full = withRolling(
    keys.map((key) => {
      const bucket = buckets.get(key);
      return {
        ...(bucket as Omit<DailyPoint, "rollingRevenue">),
        revenue: round2(bucket?.revenue ?? 0),
        paidRevenue: round2(bucket?.paidRevenue ?? 0),
        refunds: round2(bucket?.refunds ?? 0),
      };
    }),
  );

  const previousSeries = full.slice(0, days);
  const series = full.slice(-days);
  const totals = summarise(series);
  const previousTotals = summarise(previousSeries);

  /* ── window-scoped collections ─────────────────────────────────────── */
  const inWindow = source.orders.filter((order) => order.createdAt >= windowStart);
  const tradeInWindow = inWindow.filter(isTrade);
  const paymentsInWindow = source.payments.filter((payment) => payment.createdAt >= windowStart);

  const titleOf = new Map(source.books.map((book) => [book.id, book.title]));

  const ordersByStatus: OrderStatusSlice[] = ORDER_STATUSES.map((status) => {
    const rows = inWindow.filter((order) => order.status === status);
    return {
      key: status,
      label: ORDER_STATUS_LABEL[status],
      count: rows.length,
      revenue: round2(rows.reduce((sum, order) => sum + order.totalAmount, 0)),
    };
  });

  const paymentsByStatus: PaymentStatusSlice[] = PAYMENT_STATUSES.map((status) => {
    const rows = paymentsInWindow.filter((payment) => payment.status === status);
    return {
      key: status,
      label: PAYMENT_STATUS_LABEL[status],
      count: rows.length,
      revenue: round2(rows.reduce((sum, payment) => sum + payment.amount, 0)),
    };
  });

  const failedPayments =
    paymentsByStatus.find((slice) => slice.key === "FAILED")?.count ?? 0;

  const formatSplit: FormatSlice[] = ORDER_FORMATS.map((format) => {
    const rows = tradeInWindow.filter((order) => order.format === format);
    return {
      key: format,
      label: ORDER_FORMAT_LABEL[format],
      count: rows.length,
      revenue: round2(rows.reduce((sum, order) => sum + order.totalAmount, 0)),
    };
  });

  /* ── titles ────────────────────────────────────────────────────────── */
  type TitleTally = {
    units: number;
    revenue: number;
    orders: Set<string>;
    physicalUnits: number;
    digitalUnits: number;
    physicalRevenue: number;
    digitalRevenue: number;
  };

  const emptyTally = (): TitleTally => ({
    units: 0,
    revenue: 0,
    orders: new Set<string>(),
    physicalUnits: 0,
    digitalUnits: 0,
    physicalRevenue: 0,
    digitalRevenue: 0,
  });

  const perTitle = new Map<string, TitleTally>();
  for (const order of tradeInWindow) {
    for (const item of order.items) {
      const entry = perTitle.get(item.bookId) ?? emptyTally();
      const line = item.price * item.quantity;
      entry.units += item.quantity;
      entry.revenue += line;
      entry.orders.add(order.id);
      // The line's own format, not the order's — a basket can mix the two.
      if (item.format === "DIGITAL") {
        entry.digitalUnits += item.quantity;
        entry.digitalRevenue += line;
      } else {
        entry.physicalUnits += item.quantity;
        entry.physicalRevenue += line;
      }
      perTitle.set(item.bookId, entry);
    }
  }

  const titleStats: TitleStat[] = source.books
    .map((book) => {
      const entry = perTitle.get(book.id);
      return {
        bookId: book.id,
        title: book.title,
        slug: book.slug,
        author: book.author,
        category: book.category,
        coverImage: book.coverImage || null,
        units: entry?.units ?? 0,
        revenue: round2(entry?.revenue ?? 0),
        orders: entry?.orders.size ?? 0,
        physicalUnits: entry?.physicalUnits ?? 0,
        digitalUnits: entry?.digitalUnits ?? 0,
        physicalRevenue: round2(entry?.physicalRevenue ?? 0),
        digitalRevenue: round2(entry?.digitalRevenue ?? 0),
        stock: book.stock,
        lowStock: book.hasPhysical && book.stock < LOW_STOCK_THRESHOLD,
      };
    })
    .sort((a, b) => b.revenue - a.revenue || b.units - a.units);

  const topTitlesByRevenue = titleStats.slice(0, 8);
  const topTitlesByUnits = [...titleStats]
    .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
    .slice(0, 8);

  /* ── categories ────────────────────────────────────────────────────── */
  const perCategory = new Map<
    string,
    { revenue: number; units: number; orders: Set<string>; titles: Set<string> }
  >();
  for (const book of source.books) {
    const entry =
      perCategory.get(book.category) ??
      { revenue: 0, units: 0, orders: new Set<string>(), titles: new Set<string>() };
    entry.titles.add(book.id);
    perCategory.set(book.category, entry);
  }
  const categoryOf = new Map(source.books.map((book) => [book.id, book.category]));
  for (const order of tradeInWindow) {
    for (const item of order.items) {
      const category = categoryOf.get(item.bookId);
      if (!category) continue;
      const entry = perCategory.get(category);
      if (!entry) continue;
      entry.revenue += item.price * item.quantity;
      entry.units += item.quantity;
      entry.orders.add(order.id);
    }
  }

  const categories: CategoryStat[] = [...perCategory.entries()]
    .map(([category, entry]) => ({
      category,
      revenue: round2(entry.revenue),
      units: entry.units,
      orders: entry.orders.size,
      titles: entry.titles.size,
    }))
    .sort((a, b) => b.revenue - a.revenue || a.category.localeCompare(b.category));

  /* ── customers ─────────────────────────────────────────────────────── */
  // Fixed at NEW_CUSTOMER_WEEKS so the shape of this chart does not change
  // when the range switch moves — it answers a different question.
  const firstWeek = addDays(startOfWeek(windowEnd), -(NEW_CUSTOMER_WEEKS - 1) * 7);
  const weekBuckets = new Map<string, WeekPoint>();
  for (let cursor = firstWeek; cursor <= windowEnd; cursor = addDays(cursor, 7)) {
    weekBuckets.set(dayKey(cursor), {
      weekStart: dayKey(cursor),
      label: shortDate(cursor),
      customers: 0,
    });
  }
  for (const customer of source.customers) {
    if (customer.createdAt < firstWeek) continue;
    const key = dayKey(startOfWeek(customer.createdAt));
    const bucket = weekBuckets.get(key);
    if (bucket) bucket.customers += 1;
  }
  const newCustomersByWeek = [...weekBuckets.values()];

  const ordersPerCustomer = new Map<string, number>();
  for (const order of tradeInWindow) {
    const key = order.user?.id ?? order.userId;
    ordersPerCustomer.set(key, (ordersPerCustomer.get(key) ?? 0) + 1);
  }
  const distinctCustomers = ordersPerCustomer.size;
  const repeat = [...ordersPerCustomer.values()].filter((count) => count > 1).length;

  /* ── needs attention ───────────────────────────────────────────────── */
  const awaitingAction = source.actionable
    .filter((order) => order.status === "PENDING" || order.status === "PROCESSING")
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .slice(0, 6)
    .map((order) => withTitles(toOrderRow(order, now), order, titleOf));

  const digitalNotSent = source.actionable
    .filter(
      (order) =>
        order.format === "DIGITAL" && order.digitalSentAt === null && order.status !== "CANCELLED",
    )
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .slice(0, 6)
    .map((order) => withTitles(toOrderRow(order, now), order, titleOf));

  const lowStock: LowStockRow[] = source.books
    .filter((book) => book.hasPhysical && book.stock < LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 8)
    .map((book) => ({
      bookId: book.id,
      title: book.title,
      slug: book.slug,
      author: book.author,
      coverImage: book.coverImage || null,
      stock: book.stock,
    }));

  /* ── recent activity ───────────────────────────────────────────────── */
  const recentOrders = [...source.orders]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 8)
    .map((order) => withTitles(toOrderRow(order, now), order, titleOf));

  const recentPayments = [...source.payments]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 6)
    .map(toPaymentRow);

  return {
    generatedAt: now.toISOString(),
    windowDays: days,
    windowStart: dayKey(windowStart),
    windowEnd: dayKey(windowEnd),
    isPreview,
    totals,
    previousTotals,
    kpis: buildKpis(totals, previousTotals),
    series,
    previousSeries,
    ordersByStatus,
    paymentsByStatus,
    formatSplit,
    titleStats,
    topTitlesByRevenue,
    topTitlesByUnits,
    categories,
    newCustomersByWeek,
    repeatCustomers: {
      customers: distinctCustomers,
      repeat,
      rate: distinctCustomers ? repeat / distinctCustomers : 0,
      windowDays: days,
    },
    needsAttention: {
      pendingOrders: source.counts.pendingOrders,
      failedPayments,
      total: source.counts.pendingOrders + failedPayments,
      windowDays: days,
    },
    recentOrders,
    recentPayments,
    fulfilment: { awaitingAction, digitalNotSent, lowStock },
    catalogue: {
      titles: source.counts.titles,
      customers: source.counts.customers,
      allTimeOrders: source.counts.orders,
    },
  };
}

/* ════════════════════════════════════════════════════════════════════════════
   Public API
   ════════════════════════════════════════════════════════════════════════════ */

/**
 * Everything the admin dashboard needs, in one object.
 *
 * `days` is the reporting window; an equal-length window immediately before it
 * is also returned so the client can move between 7/30/90 days — and recompute
 * period-over-period deltas — without another round trip.
 */
export async function getAdminAnalytics({
  days = MAX_RANGE,
  now = new Date(),
}: { days?: number; now?: Date } = {}): Promise<AdminAnalytics> {
  const window = Math.max(1, Math.min(365, Math.round(days)));
  const comparisonStart = addDays(startOfDay(now), -(window * 2 - 1));
  // The new-customers chart is fixed at 12 weeks, which can reach further back
  // than the comparison window — read accounts from whichever is older.
  const customerStart = addDays(startOfWeek(startOfDay(now)), -(NEW_CUSTOMER_WEEKS - 1) * 7);
  const accountsFrom = customerStart < comparisonStart ? customerStart : comparisonStart;

  let source: AnalyticsSource | null = null;
  let failed = false;

  try {
    const [orders, payments, actionable, books, customers, counts] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: comparisonStart } },
        select: ORDER_SELECT,
        orderBy: { createdAt: "desc" },
      }),
      prisma.payment.findMany({
        where: { createdAt: { gte: comparisonStart } },
        select: {
          id: true,
          orderId: true,
          status: true,
          amount: true,
          createdAt: true,
          stripePaymentId: true,
          order: {
            select: {
              format: true,
              status: true,
              shippingEmail: true,
              user: { select: { name: true, email: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.findMany({
        where: {
          OR: [
            { status: { in: ["PENDING", "PROCESSING"] } },
            {
              format: "DIGITAL",
              digitalSentAt: null,
              status: { not: "CANCELLED" },
            },
          ],
        },
        select: ORDER_SELECT,
        orderBy: { createdAt: "asc" },
        take: 100,
      }),
      prisma.book.findMany({ select: BOOK_SELECT, orderBy: { title: "asc" } }),
      prisma.user.findMany({
        where: { createdAt: { gte: accountsFrom } },
        select: { id: true, name: true, email: true, image: true, createdAt: true },
      }),
      Promise.all([
        prisma.book.count(),
        prisma.user.count(),
        prisma.order.count(),
        prisma.order.count({ where: { status: "PENDING" } }),
      ]),
    ]);

    source = {
      orders,
      payments,
      actionable,
      books,
      customers,
      counts: {
        titles: counts[0],
        customers: counts[1],
        orders: counts[2],
        pendingOrders: counts[3],
      },
    };
  } catch {
    failed = true;
  }

  const empty = !source || source.orders.length === 0;
  if (PREVIEW_ENABLED && (failed || empty)) {
    return aggregate(previewAnalyticsSource(now, window), window, now, true);
  }

  if (!source) {
    source = {
      orders: [],
      payments: [],
      actionable: [],
      books: [],
      customers: [],
      counts: { titles: 0, customers: 0, orders: 0, pendingOrders: 0 },
    };
  }

  return aggregate(source, window, now, false);
}

/** Order list for `/admin/orders`. Newest first. */
export async function getAdminOrders(): Promise<AdminOrderRow[]> {
  const now = new Date();

  const shape = (orders: RawOrder[], books: Map<string, string>): AdminOrderRow[] =>
    orders.map((order) => withTitles(toOrderRow(order, now), order, books));

  return safe(
    async () => {
      const [orders, books] = await Promise.all([
        prisma.order.findMany({ select: ORDER_SELECT, orderBy: { createdAt: "desc" } }),
        prisma.book.findMany({ select: { id: true, title: true } }),
      ]);
      return shape(orders, new Map(books.map((book) => [book.id, book.title])));
    },
    [],
    (() => {
      const dataset = buildPreviewDataset(now);
      return shape(dataset.orders, new Map(dataset.books.map((b) => [b.id, b.title])));
    })(),
  );
}

/** One order, with items, shipping and payment, for `/admin/orders/[id]`. */
export async function getAdminOrder(id: string): Promise<AdminOrderDetail | null> {
  const now = new Date();

  const shape = (order: RawOrder, books: Map<string, RawBook | undefined>): AdminOrderDetail => ({
    ...withTitles(
      toOrderRow(order, now),
      order,
      new Map([...books].map(([key, book]) => [key, book?.title ?? "Untitled"])),
    ),
    userId: order.userId,
    customerImage: order.user?.image ?? null,
    adminComment: order.adminComment,
    updatedAt: order.updatedAt.toISOString(),
    shipping: {
      name: order.shippingName,
      email: order.shippingEmail,
      line1: order.shippingLine1,
      line2: order.shippingLine2,
      city: order.shippingCity,
      county: order.shippingCounty,
      postcode: order.shippingPostcode,
      country: order.shippingCountry,
    },
    items: order.items.map((item) => {
      const book = books.get(item.bookId);
      return {
        id: item.id,
        bookId: item.bookId,
        title: book?.title ?? "Untitled",
        slug: book?.slug ?? "",
        author: book?.author ?? "Andrew D. Umoren",
        coverImage: book?.coverImage || null,
        digitalFileUrl: book?.digitalFileUrl ?? null,
        quantity: item.quantity,
        price: item.price,
        format: item.format,
      };
    }),
    payment: order.payment
      ? {
          id: order.payment.id,
          status: order.payment.status,
          amount: order.payment.amount,
          createdAt: order.payment.createdAt.toISOString(),
          stripePaymentId: order.payment.stripePaymentId,
          stripeSessionId: order.payment.stripeSessionId,
        }
      : null,
  });

  const previewOrder = (() => {
    const dataset = buildPreviewDataset(now);
    const order = dataset.orders.find((candidate) => candidate.id === id);
    if (!order) return null;
    return shape(
      order,
      new Map(dataset.books.map((book) => [book.id, book])),
    );
  })();

  return safe(
    async () => {
      const order = await prisma.order.findUnique({ where: { id }, select: ORDER_SELECT });
      if (!order) return null;
      const books = await prisma.book.findMany({
        where: { id: { in: order.items.map((item) => item.bookId) } },
        select: BOOK_SELECT,
      });
      return shape(order, new Map(books.map((book) => [book.id, book])));
    },
    null,
    previewOrder ?? undefined,
  );
}

/** Payment ledger for `/admin/payments`. Newest first. */
export async function getAdminPayments(): Promise<AdminPaymentRow[]> {
  return safe(
    async () => {
      const payments = await prisma.payment.findMany({
        select: {
          id: true,
          orderId: true,
          status: true,
          amount: true,
          createdAt: true,
          stripePaymentId: true,
          order: {
            select: {
              format: true,
              status: true,
              shippingEmail: true,
              user: { select: { name: true, email: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return payments.map(toPaymentRow);
    },
    [],
    buildPreviewDataset(new Date()).payments.map(toPaymentRow),
  );
}

/** Customers with lifetime value, order count and first/last order date. */
export async function getAdminCustomers(): Promise<AdminCustomerRow[]> {
  // Resolved here so `ADMIN_EMAIL` stays server-side; the row carries a boolean.
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").toLowerCase();

  const shape = (
    customers: RawCustomer[],
    orders: { userId: string; totalAmount: number; status: OrderStatus; createdAt: Date; payment: { status: PaymentStatus; amount: number } | null }[],
  ): AdminCustomerRow[] => {
    const byUser = new Map<string, typeof orders>();
    for (const order of orders) {
      const list = byUser.get(order.userId) ?? [];
      list.push(order);
      byUser.set(order.userId, list);
    }

    return customers
      .map((customer) => {
        const list = (byUser.get(customer.id) ?? []).filter(isTrade);
        const dates = list.map((order) => order.createdAt.getTime()).sort((a, b) => a - b);
        return {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          image: customer.image,
          createdAt: customer.createdAt.toISOString(),
          orders: list.length,
          revenue: round2(list.reduce((sum, order) => sum + order.totalAmount, 0)),
          paidRevenue: round2(
            list.reduce(
              (sum, order) => sum + (order.payment?.status === "PAID" ? order.payment.amount : 0),
              0,
            ),
          ),
          firstOrderAt: dates.length ? new Date(dates[0]).toISOString() : null,
          lastOrderAt: dates.length ? new Date(dates[dates.length - 1]).toISOString() : null,
          isAdmin: adminEmail.length > 0 && customer.email.toLowerCase() === adminEmail,
        };
      })
      .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders);
  };

  return safe(
    async () => {
      const [customers, orders] = await Promise.all([
        prisma.user.findMany({
          select: { id: true, name: true, email: true, image: true, createdAt: true },
          orderBy: { createdAt: "desc" },
        }),
        prisma.order.findMany({
          select: {
            userId: true,
            totalAmount: true,
            status: true,
            createdAt: true,
            payment: { select: { status: true, amount: true } },
          },
        }),
      ]);
      return shape(customers, orders);
    },
    [],
    (() => {
      const dataset = buildPreviewDataset(new Date());
      return shape(
        dataset.customers,
        dataset.orders.map((order) => ({
          userId: order.userId,
          totalAmount: order.totalAmount,
          status: order.status,
          createdAt: order.createdAt,
          payment: order.payment ? { status: order.payment.status, amount: order.payment.amount } : null,
        })),
      );
    })(),
  );
}

export { orderRef };
