import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

function isAdmin(email?: string | null) {
  return isAdminEmail(email);
}

export async function GET() {
  const session = await auth();
  if (!isAdmin(session?.user?.email)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalRevenue, totalOrders, totalUsers, totalBooks, ordersToday, recentOrders, revenueThisMonth] = await Promise.all([
    prisma.payment.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
    prisma.order.count(),
    prisma.user.count(),
    prisma.book.count(),
    prisma.order.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { user: true, items: { include: { book: true } } },
    }),
    prisma.payment.aggregate({
      where: { status: "PAID", createdAt: { gte: startOfMonth } },
      _sum: { amount: true },
    }),
  ]);

  return NextResponse.json({
    totalRevenue: totalRevenue._sum.amount || 0,
    totalOrders,
    totalUsers,
    totalBooks,
    ordersToday,
    recentOrders,
    revenueThisMonth: revenueThisMonth._sum.amount || 0,
  });
}
