import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { auth } from "@/lib/auth";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Stand Firm Publishing order.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  // `middleware.ts` already gates /checkout; this guard is what lets us read the
  // signed-in name and email to prefill the form without a client round trip.
  const session = await auth();
  if (!session?.user) redirect("/auth/signin?callbackUrl=/checkout");

  return (
    <>
      <PageHeader
        eyebrow="Checkout"
        title="Complete Your Order"
        lede="One page, then Stripe's secure payment form. Nothing is charged until you confirm there."
      />

      <CheckoutForm
        defaultName={session.user.name ?? ""}
        defaultEmail={session.user.email ?? ""}
      />
    </>
  );
}
