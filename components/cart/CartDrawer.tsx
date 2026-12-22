"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { BookOpen, Minus, Package, Plus, ShoppingBag, Trash2 } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { BookCover } from "@/components/books/BookCover";
import { useCart } from "./CartProvider";
import { formatPrice } from "@/lib/utils";

const FREE_DELIVERY_THRESHOLD = 25;

export function CartDrawer() {
  const { items, isOpen, setCartOpen, removeItem, updateQuantity, total, itemCount } = useCart();
  const { data: session } = useSession();
  const router = useRouter();

  const hasPhysical = items.some((i) => i.format === "PHYSICAL");
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - total);

  function checkout() {
    setCartOpen(false);
    router.push(session ? "/checkout" : "/auth/signin?callbackUrl=/checkout");
  }

  return (
    <Sheet open={isOpen} onOpenChange={setCartOpen}>
      <SheetContent side="right" aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2.5">
            Your Basket
            {itemCount > 0 && (
              <span className="rounded-full bg-white/6 px-2 py-0.5 font-sans text-[0.6875rem] font-semibold tracking-[0.08em] text-fg-muted uppercase">
                {itemCount} item{itemCount === 1 ? "" : "s"}
              </span>
            )}
          </SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <div className="flex size-14 items-center justify-center rounded-full border border-line bg-white/[0.03]">
              <ShoppingBag className="size-5 text-fg-subtle" />
            </div>
            <div>
              <p className="font-serif text-lg text-fg">Your basket is empty</p>
              <p className="mt-1.5 text-sm text-fg-muted">
                Every title is written to be read, marked and lived.
              </p>
            </div>
            <Button variant="outline" onClick={() => setCartOpen(false)} asChild>
              <Link href="/books">Browse the Catalogue</Link>
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {items.map((item) => (
                <li key={`${item.bookId}-${item.format}`} className="flex gap-4 py-5">
                  <Link
                    href={`/books/${item.slug}`}
                    onClick={() => setCartOpen(false)}
                    className="focus-brass w-16 shrink-0 rounded-sm"
                  >
                    <BookCover
                      title={item.title}
                      author={item.author}
                      coverImage={item.coverImage}
                      slug={item.slug}
                      sizes="64px"
                      compact
                      className="shadow-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/books/${item.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="focus-brass block truncate font-serif text-[0.9375rem] text-fg hover:text-brass-200"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[0.6875rem] tracking-[0.1em] text-fg-subtle uppercase">
                          {item.format === "DIGITAL" ? (
                            <BookOpen className="size-3" />
                          ) : (
                            <Package className="size-3" />
                          )}
                          {item.format === "DIGITAL" ? "Ebook" : "Paperback"}
                        </p>
                      </div>
                      <p className="shrink-0 text-[0.9375rem] font-medium text-fg tnum">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-md border border-line-strong">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.bookId, item.format, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          aria-label={`Decrease quantity of ${item.title}`}
                          className="focus-brass inline-flex size-8 items-center justify-center rounded-l-md text-fg-muted transition-colors hover:bg-white/5 hover:text-fg disabled:opacity-35"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="min-w-8 text-center text-sm text-fg tnum">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.bookId, item.format, item.quantity + 1)
                          }
                          aria-label={`Increase quantity of ${item.title}`}
                          className="focus-brass inline-flex size-8 items-center justify-center rounded-r-md text-fg-muted transition-colors hover:bg-white/5 hover:text-fg"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.bookId, item.format)}
                        aria-label={`Remove ${item.title} from basket`}
                        className="focus-brass rounded-md p-1.5 text-fg-subtle transition-colors hover:text-bad"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <SheetFooter className="space-y-4">
              {hasPhysical && remaining > 0 && (
                <p className="text-xs text-fg-muted">
                  Add <span className="font-medium text-brass-300">{formatPrice(remaining)}</span>{" "}
                  more for free UK delivery.
                </p>
              )}
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-fg-muted">Subtotal</span>
                <span className="font-serif text-xl text-fg tnum">{formatPrice(total)}</span>
              </div>
              <p className="text-xs text-fg-subtle">
                {hasPhysical
                  ? "Delivery calculated at checkout."
                  : "We’ll email your download link after checkout."}
              </p>
              <div className="flex flex-col gap-2">
                <Button size="lg" onClick={checkout}>
                  Checkout
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setCartOpen(false)}>
                  Continue Browsing
                </Button>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
