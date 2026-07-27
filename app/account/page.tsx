import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { OrderStatusBadge } from "@/components/commerce/OrderStatusBadge";
import { SignOutButton } from "@/components/commerce/SignOutButton";
import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { getAccountUser, getOrderStats, orderItemCount, orderRef } from "@/lib/orders";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Account",
  description: "Your Stand Firm Publishing account.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function initialsFor(name?: string | null, email?: string | null): string {
  const fromName = name
    ?.split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
  if (fromName) return fromName.toUpperCase();
  return email?.[0]?.toUpperCase() ?? "?";
}

export default async function AccountPage() {
  // `middleware.ts` does not match /account, so this page guards itself.
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/signin?callbackUrl=/account");

  const [user, stats] = await Promise.all([
    getAccountUser(session.user.id),
    getOrderStats(session.user.id),
  ]);

  const name = user?.name ?? session.user.name ?? null;
  const email = user?.email ?? session.user.email ?? "";
  const image = user?.image ?? session.user.image ?? null;
  const { lastOrder } = stats;

  return (
    <>
      <PageHeader
        eyebrow="Your account"
        title={name ?? "Your account"}
        lede="Your orders, your details, and the way out. Nothing here is public."
      />

      <div className="container-page pt-10 pb-20 md:pt-12 md:pb-24">
        <div className="grid max-w-[62rem] gap-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16">
          <div className="min-w-0 space-y-12">
            {/* ── Identity ─────────────────────────────────────────── */}
            <section aria-labelledby="details-heading">
              <h2 id="details-heading" className="eyebrow-muted">
                Sign-in details
              </h2>

              <div className="mt-5 flex items-center gap-4">
                <Avatar size="lg" className="size-14">
                  {image && <AvatarImage src={image} alt="" />}
                  <AvatarFallback className="bg-white/[0.04] font-sans text-[0.9375rem] font-semibold text-brass-300">
                    {initialsFor(name, email)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0">
                  <p className="font-serif text-[1.25rem] leading-snug text-[#f4f5f8]">
                    {name ?? "Reader"}
                  </p>
                  <p className="mt-0.5 truncate text-[0.9375rem] text-fg-muted">{email}</p>
                </div>
              </div>

              <dl className="mt-8 max-w-md border-t border-line">
                <div className="flex items-baseline justify-between gap-6 border-b border-line py-3.5">
                  <dt className="text-[0.8125rem] text-fg-subtle">Account opened</dt>
                  <dd className="text-[0.9375rem] text-fg tnum">
                    {user ? formatDate(user.createdAt) : "—"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-6 border-b border-line py-3.5">
                  <dt className="text-[0.8125rem] text-fg-subtle">Sign-in method</dt>
                  <dd className="text-[0.9375rem] text-fg">Google</dd>
                </div>
              </dl>

              <p className="mt-5 max-w-[58ch] text-xs leading-relaxed text-fg-subtle">
                Your name, email address and picture come from the Google account you
                sign in with, so they are changed there rather than here. Delivery
                addresses are recorded per order at checkout — we do not keep an address
                book.
              </p>
            </section>

            {/* ── Orders ───────────────────────────────────────────── */}
            <section aria-labelledby="orders-heading" className="border-t border-line pt-12">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <h2 id="orders-heading" className="eyebrow-muted">
                  Orders
                </h2>
                <Link
                  href="/orders"
                  className="focus-brass inline-flex items-center gap-1.5 rounded-sm text-[0.8125rem] font-medium text-brass-300 transition-colors hover:text-brass-200"
                >
                  All orders
                  <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </div>

              {stats.count === 0 ? (
                <div className="mt-5 max-w-[58ch]">
                  <p className="text-[0.9375rem] leading-relaxed text-fg-muted">
                    You have not ordered anything yet. Everything in the catalogue is
                    available as a paperback or an ebook.
                  </p>
                  <Button className="mt-5" asChild>
                    <Link href="/books">Browse the catalogue</Link>
                  </Button>
                </div>
              ) : (
                <>
                  <dl className="mt-5 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
                    <div className="bg-ink-850 p-4">
                      <dt className="text-[0.8125rem] text-fg-subtle">Orders placed</dt>
                      <dd className="mt-1.5 font-serif text-[1.5rem] leading-none text-[#f4f5f8] tnum">
                        {stats.count}
                      </dd>
                    </div>
                    <div className="bg-ink-850 p-4">
                      <dt className="text-[0.8125rem] text-fg-subtle">Lifetime total</dt>
                      <dd className="mt-1.5 font-serif text-[1.5rem] leading-none text-[#f4f5f8] tnum">
                        {formatPrice(stats.lifetimeTotal)}
                      </dd>
                    </div>
                    <div className="bg-ink-850 p-4">
                      <dt className="text-[0.8125rem] text-fg-subtle">Last order</dt>
                      <dd className="mt-1.5 font-serif text-[1.5rem] leading-none text-[#f4f5f8] tnum">
                        {lastOrder ? formatDate(lastOrder.createdAt) : "—"}
                      </dd>
                    </div>
                  </dl>

                  {stats.cancelledCount > 0 && (
                    <p className="mt-3 text-xs text-fg-subtle">
                      Lifetime total excludes{" "}
                      <span className="tnum">{stats.cancelledCount}</span> cancelled{" "}
                      {stats.cancelledCount === 1 ? "order" : "orders"}.
                    </p>
                  )}

                  {lastOrder && (
                    <Link
                      href={`/orders/${lastOrder.id}`}
                      className="focus-brass group mt-6 -mx-3 flex flex-wrap items-center justify-between gap-4 rounded-md border-t border-line px-3 py-4 transition-colors duration-150 hover:bg-white/[0.02]"
                    >
                      <div className="min-w-0">
                        <p className="font-serif text-[1.0625rem] text-fg group-hover:text-brass-200">
                          Order <span className="tnum">{orderRef(lastOrder.id)}</span>
                        </p>
                        <p className="mt-1 text-[0.8125rem] text-fg-muted">
                          <span className="tnum">{orderItemCount(lastOrder)}</span>{" "}
                          {orderItemCount(lastOrder) === 1 ? "item" : "items"}
                          <span aria-hidden className="mx-2 text-fg-subtle/60">
                            ·
                          </span>
                          <span className="tnum">{formatPrice(lastOrder.totalAmount)}</span>
                        </p>
                      </div>
                      <OrderStatusBadge status={lastOrder.status} />
                    </Link>
                  )}
                </>
              )}
            </section>
          </div>

          {/* ── Side ───────────────────────────────────────────────── */}
          <aside className="min-w-0 space-y-8">
            <section aria-labelledby="session-heading" className="surface p-5">
              <h2 id="session-heading" className="eyebrow-muted">
                This device
              </h2>
              <p className="mt-3 text-[0.875rem] leading-relaxed text-fg-muted">
                Signing out ends the session on this device only. Your basket stays in
                this browser.
              </p>
              <div className="mt-5">
                <SignOutButton />
              </div>
            </section>

            <section aria-labelledby="privacy-heading" className="surface-quiet p-5">
              <h2 id="privacy-heading" className="eyebrow-muted">
                Your data
              </h2>
              <p className="mt-3 text-[0.875rem] leading-relaxed text-fg-muted">
                We keep what we need to fulfil your orders and nothing more. To have your
                account removed, ask us.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href="/contact">Contact us</Link>
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/privacy">Privacy</Link>
                </Button>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
