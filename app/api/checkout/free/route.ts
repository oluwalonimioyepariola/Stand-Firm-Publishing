import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deliverDigitalOrder } from "@/lib/fulfilment";
import { basketTotal, checkoutPayloadSchema } from "@/lib/checkout-items";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = checkoutPayloadSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "No items" }, { status: 400 });
    }

    const { items } = parsed.data;

    // Only genuinely free baskets may skip Stripe.
    if (basketTotal(items) > 0) {
      return NextResponse.json(
        { error: "Cart is not free, use Stripe checkout" },
        { status: 400 },
      );
    }

    if (items.some((item) => item.format !== "DIGITAL")) {
      return NextResponse.json(
        { error: "Only ebooks can be ordered without payment" },
        { status: 400 },
      );
    }

    // Create the order immediately
    const order = await prisma.order.create({
      data: {
        userId: session.user.id,
        // Set below by deliverDigitalOrder once the links are confirmed.
        status: "PENDING",
        format: "DIGITAL",
        totalAmount: 0,
        shippingEmail: session.user.email!,
        items: {
          create: items.map((item) => ({
            bookId: item.bookId,
            quantity: item.quantity,
            price: 0,
            format: "DIGITAL",
          })),
        },
      },
      include: { items: { include: { book: true } } },
    });

    // Create a payment record of £0
    await prisma.payment.create({
      data: {
        orderId: order.id,
        amount: 0,
        status: "PAID",
      },
    });

    // Delivered now if every title already has a download link; otherwise the
    // order waits, unsent, until the admin uploads the file and presses send.
    const delivery = await deliverDigitalOrder(order.id);

    return NextResponse.json({ orderId: order.id, delivered: delivery.sent });
  } catch (error) {
    console.error("Free checkout error:", error);
    return NextResponse.json(
      { error: "We couldn't complete your order just now. Please try again." },
      { status: 500 },
    );
  }
}
