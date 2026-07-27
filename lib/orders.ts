import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PREVIEW_BOOKS, PREVIEW_ENABLED } from "@/lib/fixtures";

/**
 * Server-side order reads for the customer-facing commerce pages.
 *
 * Mirrors `lib/queries.ts`: every read goes through `safe()` so a database
 * hiccup degrades to an empty state instead of a 500, and design/preview mode
 * (`SFP_PREVIEW_DATA=1`) can render the pages without a live Neon connection.
 *
 * Every function is scoped by `userId`. Nothing here ever returns another
 * customer's order — `/orders/[id]` relies on that to decide when to 404.
 */

const ORDER_INCLUDE = {
  items: { include: { book: true } },
  payment: true,
} as const;

export type OrderWithDetail = Prisma.OrderGetPayload<{
  include: { items: { include: { book: true } }; payment: true };
}>;

export type OrderItemWithBook = OrderWithDetail["items"][number];

export type AccountUser = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  createdAt: Date;
};

export type OrderStats = {
  count: number;
  lifetimeTotal: number;
  cancelledCount: number;
  lastOrder: OrderWithDetail | null;
};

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

/**
 * Human-readable order reference. The database id is a cuid, which is useless
 * to read out over the phone, so we show the same short form the admin screens
 * and confirmation emails already use.
 */
export function orderRef(id: string): string {
  return id.slice(-8).toUpperCase();
}

/** True when the customer is still waiting on us for something. */
export function isAwaitingAction(order: { status: OrderWithDetail["status"] }): boolean {
  return order.status === "PENDING" || order.status === "PROCESSING";
}

export function orderItemCount(order: Pick<OrderWithDetail, "items">): number {
  return order.items.reduce((total, item) => total + item.quantity, 0);
}

export async function getUserOrders(userId: string): Promise<OrderWithDetail[]> {
  return safe(
    () =>
      prisma.order.findMany({
        where: { userId },
        include: ORDER_INCLUDE,
        orderBy: { createdAt: "desc" },
      }),
    [],
    previewOrders(userId),
  );
}

export async function getUserOrder(userId: string, id: string): Promise<OrderWithDetail | null> {
  return safe(
    () =>
      prisma.order.findFirst({
        where: { id, userId },
        include: ORDER_INCLUDE,
      }),
    null,
    previewOrders(userId).find((order) => order.id === id) ?? null,
  );
}

/**
 * Confirmation lookup. Stripe redirects back with `session_id` before the
 * webhook has necessarily finished writing the order, and the free-order route
 * redirects with `order_id`. Either may legitimately miss, so the caller is
 * expected to treat `null` as "not written yet", not as an error.
 */
export async function getConfirmationOrder({
  userId,
  orderId,
  sessionId,
}: {
  userId: string;
  orderId?: string;
  sessionId?: string;
}): Promise<OrderWithDetail | null> {
  if (!orderId && !sessionId) return null;

  return safe(
    () =>
      prisma.order.findFirst({
        where: {
          userId,
          ...(orderId ? { id: orderId } : { stripeSessionId: sessionId }),
        },
        include: ORDER_INCLUDE,
      }),
    null,
    // In preview mode the Stripe session id is random, so show the most recent
    // fixture order rather than the "still processing" state.
    previewOrders(userId).find((order) => order.id === orderId) ??
      previewOrders(userId)[0] ??
      null,
  );
}

export async function getOrderStats(userId: string): Promise<OrderStats> {
  const orders = await getUserOrders(userId);

  return {
    count: orders.length,
    cancelledCount: orders.filter((order) => order.status === "CANCELLED").length,
    lifetimeTotal: orders
      .filter((order) => order.status !== "CANCELLED")
      .reduce((total, order) => total + order.totalAmount, 0),
    lastOrder: orders[0] ?? null,
  };
}

export async function getAccountUser(userId: string): Promise<AccountUser | null> {
  return safe(
    () =>
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, image: true, createdAt: true },
      }),
    null,
    {
      id: userId,
      name: "Grace Adeyemi",
      email: "grace@example.com",
      image: null,
      createdAt: new Date("2025-11-04"),
    },
  );
}

/* ══════════════════════════════════════════════════════════════════════
   Preview fixtures — only ever reachable with SFP_PREVIEW_DATA=1
   ══════════════════════════════════════════════════════════════════════ */

type PreviewItemSeed = {
  bookIndex: number;
  quantity: number;
  format: OrderWithDetail["format"];
  price: number;
};

function previewItems(
  orderId: string,
  seeds: PreviewItemSeed[],
): OrderWithDetail["items"] {
  return seeds.map((seed, index) => {
    const book = PREVIEW_BOOKS[seed.bookIndex % PREVIEW_BOOKS.length];
    return {
      id: `${orderId}-i${index + 1}`,
      orderId,
      bookId: book.id,
      quantity: seed.quantity,
      price: seed.price,
      format: seed.format,
      book,
    };
  });
}

function previewOrder(seed: {
  id: string;
  userId: string;
  status: OrderWithDetail["status"];
  format: OrderWithDetail["format"];
  createdAt: Date;
  updatedAt: Date;
  items: PreviewItemSeed[];
  paymentStatus: NonNullable<OrderWithDetail["payment"]>["status"];
  trackingNumber?: string | null;
  digitalSentAt?: Date | null;
  adminComment?: string | null;
}): OrderWithDetail {
  const items = previewItems(seed.id, seed.items);
  const totalAmount = items.reduce((total, item) => total + item.price * item.quantity, 0);
  const physical = seed.format === "PHYSICAL";

  return {
    id: seed.id,
    userId: seed.userId,
    status: seed.status,
    format: seed.format,
    totalAmount,
    stripeSessionId: `cs_test_${seed.id}`,
    stripePaymentId: `pi_test_${seed.id}`,
    shippingName: physical ? "Grace Adeyemi" : null,
    shippingEmail: "grace@example.com",
    shippingLine1: physical ? "42 Ebenezer Road" : null,
    shippingLine2: physical ? "Flat 3" : null,
    shippingCity: physical ? "Manchester" : null,
    shippingCounty: physical ? "Greater Manchester" : null,
    shippingPostcode: physical ? "M14 5TQ" : null,
    shippingCountry: physical ? "GB" : null,
    adminComment: seed.adminComment ?? null,
    trackingNumber: seed.trackingNumber ?? null,
    digitalSentAt: seed.digitalSentAt ?? null,
    createdAt: seed.createdAt,
    updatedAt: seed.updatedAt,
    items,
    payment: {
      id: `${seed.id}-pay`,
      orderId: seed.id,
      stripePaymentId: `pi_test_${seed.id}`,
      stripeSessionId: `cs_test_${seed.id}`,
      amount: totalAmount,
      status: seed.paymentStatus,
      createdAt: seed.createdAt,
      updatedAt: seed.updatedAt,
    },
  };
}

function previewOrders(userId: string): OrderWithDetail[] {
  if (!PREVIEW_ENABLED) return [];

  return [
    previewOrder({
      id: "prv0000000000c4f81c2a",
      userId,
      status: "PROCESSING",
      format: "PHYSICAL",
      createdAt: new Date("2026-07-21"),
      updatedAt: new Date("2026-07-23"),
      paymentStatus: "PAID",
      trackingNumber: "RM418827364GB",
      items: [
        { bookIndex: 0, quantity: 1, format: "PHYSICAL", price: 12.99 },
        { bookIndex: 3, quantity: 2, format: "PHYSICAL", price: 12.99 },
      ],
      adminComment: "Posted by Royal Mail 48 on Thursday afternoon.",
    }),
    previewOrder({
      id: "prv0000000009ac3d0b",
      userId,
      status: "DELIVERED",
      format: "DIGITAL",
      createdAt: new Date("2026-06-09"),
      updatedAt: new Date("2026-06-09"),
      paymentStatus: "PAID",
      digitalSentAt: new Date("2026-06-09"),
      items: [{ bookIndex: 1, quantity: 1, format: "DIGITAL", price: 7.99 }],
    }),
    previewOrder({
      id: "prv00000000002b77e5",
      userId,
      status: "PENDING",
      format: "PHYSICAL",
      createdAt: new Date("2026-07-25"),
      updatedAt: new Date("2026-07-25"),
      paymentStatus: "PAID",
      items: [{ bookIndex: 2, quantity: 1, format: "PHYSICAL", price: 12.99 }],
    }),
    previewOrder({
      id: "prv0000000000006d14aa",
      userId,
      status: "CANCELLED",
      format: "PHYSICAL",
      createdAt: new Date("2026-04-02"),
      updatedAt: new Date("2026-04-04"),
      paymentStatus: "REFUNDED",
      items: [{ bookIndex: 4, quantity: 1, format: "PHYSICAL", price: 10.99 }],
    }),
  ];
}
