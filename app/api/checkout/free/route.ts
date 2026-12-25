import { publishedBooks } from "@/lib/queries";
import { z } from "zod";
import { after } from "next/server";
import { ebookAttachment, isEpubReady, recordEpubResponse } from "@/lib/ebooks";
import { EBOOK_IS_FREE, EBOOK_PRICE } from "@/lib/pricing";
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

    const body = await req.json();
    if (body?.download !== undefined) {
      const request = z
        .object({
          download: z.string().min(1),
          email: z.string().trim().email(),
        })
        .safeParse(body);
      if (!request.success)
        return NextResponse.json(
          { error: "Enter a valid email address." },
          { status: 400 },
        );
      const userId = session.user.id;
      const email = session.user.email;
      if (!email || email.toLowerCase() !== request.data.email.toLowerCase())
        return NextResponse.json(
          { error: "Use the email address for your signed-in account." },
          { status: 403 },
        );
      const bookId = request.data.download;
      const book = await prisma.book.findUnique({ where: { id: bookId } });
      if (!book || !isEpubReady(book))
        return NextResponse.json(
          { error: "EPUB unavailable." },
          { status: 404 },
        );
      const attachment = await ebookAttachment(book, true);
      if (!attachment)
        return NextResponse.json(
          { error: "The EPUB could not be downloaded. Please try again." },
          { status: 502 },
        );
      // Serialize retries for this account, including requests from another tab.
      const result = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
        const current = await tx.book.findUnique({ where: { id: bookId } });
        if (
          !current ||
          !isEpubReady(current) ||
          current.digitalFileUrl !== book.digitalFileUrl
        )
          return false;
        const entitlement = await tx.orderItem.findFirst({
          where: {
            bookId,
            format: "DIGITAL",
            order: {
              userId,
              status: { not: "CANCELLED" },
              payment: { status: "PAID" },
            },
          },
          select: { id: true },
        });
        if (entitlement) return { orderId: null, itemId: entitlement.id };
        const order = await tx.order.create({
          data: {
            userId,
            format: "DIGITAL",
            totalAmount: EBOOK_PRICE,
            shippingEmail: email,
            payment: { create: { amount: EBOOK_PRICE, status: "PAID" } },
            items: {
              create: {
                bookId,
                quantity: 1,
                price: EBOOK_PRICE,
                format: "DIGITAL",
              },
            },
          },
          select: { id: true, items: { select: { id: true } } },
        });
        return { orderId: order.id, itemId: order.items[0].id };
      });
      if (result === false)
        return NextResponse.json(
          { error: "The edition changed. Refresh and try again." },
          { status: 409 },
        );
      const { orderId, itemId } = result;
      await recordEpubResponse(bookId, itemId, attachment);
      if (orderId)
        after(async () => {
          await deliverDigitalOrder(orderId);
        });
      return attachment;
    }
    const parsed = checkoutPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "No items" }, { status: 400 });
    }

    const { items } = parsed.data;

    // Only genuinely free baskets may skip Stripe.
    if (!EBOOK_IS_FREE || EBOOK_PRICE !== 0 || basketTotal(items) > 0) {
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

    const ids = [...new Set(items.map((item) => item.bookId))];
    const available = await prisma.book.findMany({
      where: {
        id: { in: ids },
        ...publishedBooks(),
        hasDigital: true,
      },
    });
    if (available.length !== ids.length || !available.every(isEpubReady)) {
      return NextResponse.json(
        { error: "An ebook in your basket is unavailable." },
        { status: 400 },
      );
    }

    const order = await prisma.order.create({
      data: {
        userId: session.user.id,
        // Set below by deliverDigitalOrder once the links are confirmed.
        status: "PENDING",
        format: "DIGITAL",
        totalAmount: 0,
        payment: { create: { amount: 0, status: "PAID" } },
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
      select: { id: true },
    });

    // Email issuance is separate from a verified request for the file.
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
