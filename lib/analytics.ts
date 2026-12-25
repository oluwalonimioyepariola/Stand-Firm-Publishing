import { linkFields } from "@/lib/printlink";
import { sale } from "@/components/admin/recordScope";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { calendarDate, trend, type Period } from "@/lib/report-period";

export async function analyticsAccess() {
  const session = await auth();
  return !session?.user ? 401 : isAdminEmail(session.user.email) ? 200 : 403;
}

async function authorize(path: string) {
  const status = await analyticsAccess();
  if (status === 401)
    redirect("/auth/signin?callbackUrl=" + encodeURIComponent(path));
  if (status !== 200) redirect("/");
}

export function orderRef(id: string): string {
  return id.slice(-6).toUpperCase();
}

type Window = NonNullable<Period>;
const cover = {
  id: true,
  title: true,
  author: true,
  coverImage: true,
  slug: true,
} as const;
const payment = { select: { status: true, amount: true } } as const;
async function events(period: Window, bookId?: string) {
  const [first, totals] = await Promise.all([
    prisma.bookEvent.groupBy({ by: ["kind"], _min: { createdAt: true } }),
    prisma.bookEvent.groupBy({
      by: ["kind", "provider"],
      where: { bookId, createdAt: period.createdAt },
      _count: true,
    }),
  ]);
  function firstDay(kind: string) {
    const date = first.find((row) => row.kind === kind)?._min.createdAt;
    return date && date < period.createdAt.lt
      ? calendarDate(date, period.zone)
      : null;
  }
  const downloadStart = firstDay("download"),
    clickStart = firstDay("click");
  const clicks = linkFields.map(({ key, label }) => ({
    label,
    count:
      totals.find((row) => row.kind === "click" && row.provider === key)
        ?._count ?? 0,
  }));
  return {
    downloadStart,
    clickStart,
    clicks,
    downloads: downloadStart
      ? (totals.find(
          (row) => row.kind === "download" && row.provider === "epub",
        )?._count ?? 0)
      : null,
    activations: clickStart
      ? clicks.reduce((sum, row) => sum + row.count, 0)
      : null,
  };
}

export async function getBookPerformance(bookId: string, period: Window) {
  await authorize("/admin/books");
  const [book, orders, activity] = await Promise.all([
    prisma.book.findUnique({
      where: { id: bookId },
      select: {
        ...cover,
        visibility: true,

        description: true,
      },
    }),
    prisma.order.findMany({
      where: {
        ...sale,
        createdAt: period.createdAt,
        items: { some: { bookId } },
      },
      select: {
        status: true,
        totalAmount: true,
        payment,
        digitalSentAt: true,
        items: {
          where: { bookId },
          select: { format: true, quantity: true, price: true },
        },
      },
    }),
    events(period, bookId),
  ]);
  if (!book) return null;
  let sales = 0,
    physical = 0,
    delivered = 0,
    emailed = 0,
    pence = 0,
    units = 0;
  for (const order of orders) {
    let paid = false;
    for (const item of order.items) {
      if (item.format === "DIGITAL") {
        if (order.status === "DELIVERED") delivered += item.quantity;
        if (order.digitalSentAt) emailed += item.quantity;
      }
      if (item.price <= 0 || !order.payment?.amount) continue;
      paid = true;
      units += item.quantity;
      if (item.format === "PHYSICAL") physical += item.quantity;
      pence += Math.round(item.price * 100) * item.quantity;
    }
    if (paid) sales++;
  }
  return {
    book,

    sales,
    physical,
    units,
    revenue: pence / 100,
    delivered,
    emailed,
    ...activity,
    label: period.label,
  };
}
export type PerformanceData = NonNullable<
  Awaited<ReturnType<typeof getBookPerformance>>
>;

export async function getAdminAnalytics(period: Window) {
  await authorize("/admin?" + period.query);
  const catalogue = { visibility: { not: "deleted" } };
  const [
    orders,
    recent,
    activity,
    total,
    featured,
    releases,
    published,
    pending,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { ...sale, createdAt: period.createdAt },
      select: {
        createdAt: true,
        userId: true,
        payment,
        items: {
          select: {
            bookId: true,
            format: true,
            price: true,
            quantity: true,
            book: { select: { category: true } },
          },
        },
      },
    }),
    prisma.order.findMany({
      where: { createdAt: period.createdAt },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 6,
      select: {
        id: true,
        createdAt: true,
        status: true,
        user: { select: { id: true, name: true, email: true } },
        format: true,
        totalAmount: true,
        items: { select: { book: { select: { title: true } } } },
      },
    }),
    events(period),
    prisma.book.count({ where: catalogue }),
    prisma.book.count({ where: { ...catalogue, isFeatured: true } }),
    prisma.book.count({ where: { ...catalogue, isNewRelease: true } }),
    prisma.book.count({
      where: { visibility: "published", publishedAt: { lte: new Date() } },
    }),
    prisma.order.count({ where: { status: "PENDING" } }),
  ]);
  const days = new Map<string, { orders: number; pence: number }>();
  const titles = new Map<
    string,
    { orders: number; units: number; pence: number }
  >();
  const users = new Set<string>();
  const categories = new Map<string, number>();
  const formats = { DIGITAL: 0, PHYSICAL: 0 };
  let pence = 0,
    paid = 0,
    free = 0;
  for (const order of orders) {
    const amount = Math.round((order.payment?.amount ?? 0) * 100);
    if (amount) paid++;
    else free++;
    users.add(order.userId);
    pence += amount;
    const key = calendarDate(order.createdAt, period.zone);
    const day = days.get(key) ?? { orders: 0, pence: 0 };
    day.orders++;
    day.pence += amount;
    days.set(key, day);
    const seen = new Set<string>();
    for (const item of order.items) {
      formats[item.format] += item.quantity;
      const title = titles.get(item.bookId) ?? {
        orders: 0,
        units: 0,
        pence: 0,
      };
      if (!seen.has(item.bookId)) title.orders++;
      seen.add(item.bookId);
      title.units += item.quantity;
      if (amount) {
        const line = Math.round(item.price * 100) * item.quantity;
        title.pence += line;
        const name = item.book.category || "Uncategorised";
        categories.set(name, (categories.get(name) ?? 0) + line);
      }
      titles.set(item.bookId, title);
    }
  }
  const top = [...titles]
    .sort(
      (a, b) =>
        b[1].orders - a[1].orders ||
        b[1].units - a[1].units ||
        a[0].localeCompare(b[0]),
    )
    .slice(0, 5);
  const books = await prisma.book.findMany({
    where: { id: { in: top.map(([id]) => id) } },
    select: cover,
  });
  const ranking = top.flatMap(([id, stats]) => {
    const book = books.find((b) => b.id === id);
    return book ? [{ ...book, ...stats }] : [];
  });
  return {
    paid,
    free,
    customers: users.size,
    revenue: pence / 100,
    formats,
    series: trend(period, days),
    ranking,
    categories: [...categories].sort((a, b) => b[1] - a[1]),
    recent,
    activity,
    total,
    featured,
    releases,
    published,
    pending,
  };
}
