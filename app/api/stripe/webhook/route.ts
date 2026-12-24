import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { deliverDigitalOrder } from "@/lib/fulfilment";
import { sendOrderConfirmedEmail } from "@/lib/email";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err) {
    console.error(
      "Webhook signature error:",
      err instanceof Error ? err.message : err,
    );
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    try {
      if (session.payment_status !== "paid")
        return NextResponse.json({ received: true });
      if (
        await prisma.order.findUnique({
          where: { stripeSessionId: session.id },
          select: { id: true },
        })
      )
        return NextResponse.json({ received: true });
      const metadata = session.metadata!;
      const intent =
        metadata.direct === "1" && typeof session.payment_intent === "string"
          ? await stripe.paymentIntents.retrieve(session.payment_intent)
          : null;
      const userId = metadata.userId;
      const format = metadata.format as "PHYSICAL" | "DIGITAL";
      const items: {
        bookId: string;
        quantity: number;
        price: number;
        format: string;
      }[] = JSON.parse(metadata.items);
      const totalAmount = (session.amount_total || 0) / 100;
      const shippingAddress =
        intent?.shipping?.address ??
        session.collected_information?.shipping_details?.address ??
        null;
      const shippingName =
        intent?.shipping?.name ??
        session.collected_information?.shipping_details?.name ??
        session.customer_details?.name ??
        "";
      const customerEmail = session.customer_details?.email || "";

      // Create order
      const order = await prisma.$transaction(async (tx) => {
        const created = await tx.order.create({
          data: {
            userId,
            status: "PENDING",
            format,
            totalAmount,
            stripeSessionId: session.id,
            stripePaymentId: session.payment_intent as string,
            shippingName,
            shippingEmail: customerEmail,
            shippingLine1: shippingAddress?.line1 || null,
            shippingLine2: shippingAddress?.line2 || null,
            shippingCity: shippingAddress?.city || null,
            shippingCounty: shippingAddress?.state || null,
            shippingPostcode: shippingAddress?.postal_code || null,
            shippingCountry: shippingAddress?.country || null,
            items: {
              create: items.map((item) => ({
                bookId: item.bookId,
                quantity: item.quantity,
                price: item.price,
                format: item.format as "PHYSICAL" | "DIGITAL",
              })),
            },
          },
          include: { items: { include: { book: true } } },
        });

        // Create payment record
        await tx.payment.create({
          data: {
            orderId: created.id,
            stripePaymentId: session.payment_intent as string,
            stripeSessionId: session.id,
            amount: totalAmount,
            status: "PAID",
          },
        });

        for (const item of items) {
          if (item.format === "PHYSICAL") {
            const stock = await tx.book.updateMany({
              where: { id: item.bookId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (!stock.count) {
              // Keep the paid order visible to staff even if stock changed at Stripe.
              await tx.book.updateMany({
                where: { id: item.bookId, stock: { lt: item.quantity } },
                data: { stock: 0 },
              });
              console.error(
                "Insufficient stock for paid order",
                created.id,
                item.bookId,
              );
            }
          }
        }
        return created;
      });
      if (format === "DIGITAL") {
        // Emails the download links and marks the order delivered — but only
        // when every title has a link. Otherwise it stays "not yet sent".
        await deliverDigitalOrder(order.id);
      } else {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (user?.email) {
          await sendOrderConfirmedEmail({
            name: user.name || "friend",
            email: user.email,
            orderId: order.id,
            items: order.items.map((i) => ({
              title: i.book.title,
              quantity: i.quantity,
              price: i.price,
            })),
            total: totalAmount,
            format,
          });
        }
      }
    } catch (err) {
      if (
        await prisma.order.findUnique({
          where: { stripeSessionId: session.id },
          select: { id: true },
        })
      )
        return NextResponse.json({ received: true });
      console.error("Webhook processing error:", err);
      return NextResponse.json({ error: "Processing failed" }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}
