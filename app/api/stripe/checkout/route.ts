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

    const parsed = checkoutPayloadSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "No items" }, { status: 400 });
    }

    const { items, format } = parsed.data;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    // Build Stripe line items
    const lineItems = items.map((item) => ({
      price_data: {
        currency: STRIPE_CURRENCY,
        product_data: {
          name: item.title,
          description: `${item.format === "DIGITAL" ? "Digital Download" : "Physical Book"} — Andrew D. Umoren`,
          images: item.coverImage ? [item.coverImage] : [],
          metadata: { bookId: item.bookId, format: item.format },
        },
        unit_amount: formatAmountForStripe(item.price),
      },
      quantity: item.quantity,
    }));

    const isPhysical = format === "PHYSICAL" || items.some((i) => i.format === "PHYSICAL");

    const checkoutSession = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: lineItems,
      currency: STRIPE_CURRENCY,
      customer_email: session.user.email!,
      billing_address_collection: "required",
      shipping_address_collection: isPhysical
        ? { allowed_countries: ["GB", "US", "CA", "AU", "NG", "GH", "ZA"] }
        : undefined,
      metadata: {
        userId: session.user.id,
        format: isPhysical ? "PHYSICAL" : "DIGITAL",
        items: JSON.stringify(items.map((i) => ({ bookId: i.bookId, quantity: i.quantity, price: i.price, format: i.format }))),
      },
      success_url: `${appUrl}/order/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/checkout`,
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    console.error("Stripe checkout error:", error);
    return NextResponse.json(
      { error: "We couldn't reach the payment page. Please try again." },
      { status: 500 },
    );
  }
}
