import { publishedBooks } from "@/lib/queries";
import { isEpubReady } from "@/lib/ebooks";
import { prisma } from "@/lib/prisma";
import { deliverySchema } from "@/lib/paperback";
import { SHIPPING_COUNTRIES } from "@/components/commerce/countries";
import { normaliseGift } from "@/lib/pricing";
import { SITE_URL } from "@/lib/site";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { stripe, formatAmountForStripe, STRIPE_CURRENCY } from "@/lib/stripe";
import { checkoutPayloadSchema } from "@/lib/checkout-items";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = checkoutPayloadSchema
      .extend({
        returnUrl: z.string().max(2048).optional(),
        attempt: z.string().uuid().optional(),
      })
      .safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "No items" }, { status: 400 });
    }

    const { items, attempt, shipping, email, returnUrl } = parsed.data;
    const isPhysical = items.some((i) => i.format === "PHYSICAL");
    const ids = items.map((i) => i.bookId);
    const records = await prisma.book.findMany({
      where: { id: { in: ids }, ...publishedBooks() },
    });
    if (records.length !== items.length)
      return NextResponse.json(
        { error: "Refresh your basket and try again." },
        { status: 409 },
      );
    for (const item of items) {
      const record = records.find((b) => b.id === item.bookId)!;
      if (
        item.format === "PHYSICAL"
          ? !record.hasPhysical ||
            record.price <= 0 ||
            record.stock < item.quantity ||
            record.price !== item.price
          : !isEpubReady(record) || item.price !== normaliseGift(item.price)
      ) {
        return NextResponse.json(
          { error: "Price or availability changed. Refresh and try again." },
          { status: 409 },
        );
      }
      item.title = record.title;
      item.author = record.author;
      item.coverImage = record.coverImage;
    }
    const appUrl = new URL(process.env.NEXT_PUBLIC_APP_URL || SITE_URL).origin;
    const direct = !!attempt && !!returnUrl && isPhysical;
    const cancel = new URL("/checkout", appUrl);
    const address = deliverySchema.safeParse({ ...shipping, email });
    if (direct) {
      if (!address.success || items.length !== 1)
        return NextResponse.json(
          { error: "Check the delivery details." },
          { status: 400 },
        );
      const target = new URL(returnUrl, appUrl);
      if (
        target.origin !== appUrl ||
        !["/", "/books", "/books/" + records[0].slug].includes(
          target.pathname,
        ) ||
        target.searchParams.get("book") !== items[0].bookId
      )
        return NextResponse.json(
          { error: "Invalid return link." },
          { status: 400 },
        );
      cancel.pathname = target.pathname;
      cancel.search = target.search;
    }
    const destination = direct && address.success ? address.data : null;
    // Build Stripe line items
    const lineItems = items.map((item) => ({
      price_data: {
        currency: STRIPE_CURRENCY,
        product_data: {
          name: item.title,
          description: `${item.format === "DIGITAL" ? "Digital Download" : "Physical Book"} — ${item.author}`,
          images: item.coverImage.startsWith("https://")
            ? [item.coverImage]
            : [],
          metadata: { bookId: item.bookId, format: item.format },
        },
        unit_amount: formatAmountForStripe(item.price),
      },
      quantity: item.quantity,
    }));

    const checkoutSession = await stripe.checkout.sessions.create(
      {
        payment_method_types: ["card"],
        mode: "payment",
        line_items: lineItems,
        currency: STRIPE_CURRENCY,
        customer_email: destination?.email ?? session.user.email!,
        payment_intent_data: destination
          ? {
              shipping: {
                name: destination.name,
                address: {
                  line1: destination.line1,
                  line2: destination.line2,
                  city: destination.city,
                  state: destination.county,
                  country: destination.country,
                  postal_code: destination.postcode,
                },
              },
            }
          : undefined,
        billing_address_collection: destination ? "auto" : "required",
        shipping_address_collection:
          isPhysical && !destination
            ? { allowed_countries: SHIPPING_COUNTRIES.map((c) => c.code) }
            : undefined,
        metadata: {
          userId: session.user.id,
          direct: destination ? "1" : "0",
          format: isPhysical ? "PHYSICAL" : "DIGITAL",
          items: JSON.stringify(
            items.map((i) => ({
              bookId: i.bookId,
              quantity: i.quantity,
              price: i.price,
              format: i.format,
            })),
          ),
        },
        success_url: `${appUrl}/order/success?session_id={CHECKOUT_SESSION_ID}${direct ? "&direct=1" : ""}`,
        cancel_url: cancel.href,
      },
      direct
        ? { idempotencyKey: `paperback-${session.user.id}-${attempt}` }
        : undefined,
    );

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    console.error("Stripe checkout error:", error);
    return NextResponse.json(
      { error: "We couldn't reach the payment page. Please try again." },
      { status: 500 },
    );
  }
}
