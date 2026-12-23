import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deliverDigitalOrder } from "@/lib/fulfilment";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.bookId !== "string") {
    return NextResponse.json({ error: "Missing book" }, { status: 400 });
  }
  const book = await prisma.book.findUnique({
    where: { id: body.bookId },
    select: { id: true, hasDigital: true },
  });
  if (!book?.hasDigital) {
    return NextResponse.json({ error: "Ebook unavailable" }, { status: 404 });
  }
  const existing = await prisma.order.findFirst({
    where: {
      userId: session.user.id,
      format: "DIGITAL",
      status: { not: "CANCELLED" },
      items: { some: { bookId: book.id } },
    },
    select: { id: true },
  });
  if (existing) return NextResponse.json({ orderId: existing.id });

  const order = await prisma.order.create({
    data: {
      userId: session.user.id,
      status: "PENDING",
      format: "DIGITAL",
      totalAmount: 0,
      shippingEmail: session.user.email,
      items: {
        create: { bookId: book.id, quantity: 1, price: 0, format: "DIGITAL" },
      },
    },
    select: { id: true },
  });
  await deliverDigitalOrder(order.id);
  return NextResponse.json({ orderId: order.id });
}
