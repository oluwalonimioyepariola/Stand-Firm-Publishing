import { z } from "zod";
import { after } from "next/server";
import { ebookAttachment, isEpubReady } from "@/lib/ebooks";
import { EBOOK_PRICE } from "@/lib/pricing";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deliverDigitalOrder } from "@/lib/fulfilment";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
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
      return NextResponse.json({ error: "EPUB unavailable." }, { status: 404 });
    const attachment = await ebookAttachment(book, true);
    if (!attachment)
      return NextResponse.json(
        { error: "The EPUB could not be downloaded. Please try again." },
        { status: 502 },
      );
    // Serialize retries for this account, including requests from another tab.
    const orderId = await prisma.$transaction(async (tx) => {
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
      if (entitlement) return null;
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
        select: { id: true },
      });
      return order.id;
    });
    if (orderId === false)
      return NextResponse.json(
        { error: "The edition changed. Refresh and try again." },
        { status: 409 },
      );
    if (orderId)
      after(async () => {
        await deliverDigitalOrder(orderId);
      });
    return attachment;
  } catch (error) {
    console.error("EPUB download error:", error);
    return NextResponse.json(
      { error: "We couldn't download your ebook just now. Please try again." },
      { status: 500 },
    );
  }
}
