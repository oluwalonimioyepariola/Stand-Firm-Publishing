"use client";

import { useEffect } from "react";

import { useCart } from "@/components/cart/CartProvider";
import { CHECKOUT_PENDING_KEY, type PurchasedKey } from "./lines";

/**
 * Empties the basket once an order has been placed.
 *
 * Stripe redirects straight from its own domain to the confirmation page, so
 * this is the only point at which the client-side basket can be reconciled.
 *
 * A basket holding both paperbacks and ebooks is paid for in two separate
 * orders (see `app/checkout/CheckoutForm.tsx`), so clearing everything would
 * throw away the half that has not been paid for. We therefore remove exactly
 * the lines that were purchased:
 *
 *   1. the order's own items, when the webhook has already written them;
 *   2. otherwise the lines checkout recorded in `sessionStorage` before it
 *      handed over to Stripe;
 *   3. and failing both, the whole basket — never leaving paid items behind
 *      where they could be bought twice.
 */
export function ClearBasketOnMount({ purchased }: { purchased?: PurchasedKey[] }) {
  const { clearCart, removeItem } = useCart();

  useEffect(() => {
    const keys = purchased?.length ? purchased : readPendingKeys();

    if (keys.length === 0) {
      clearCart();
    } else {
      for (const key of keys) removeItem(key.bookId, key.format);
    }

    try {
      sessionStorage.removeItem(CHECKOUT_PENDING_KEY);
    } catch {
      /* private browsing — nothing to clean up */
    }
  }, [purchased, clearCart, removeItem]);

  return null;
}

function readPendingKeys(): PurchasedKey[] {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_PENDING_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((entry): entry is PurchasedKey => {
      if (typeof entry !== "object" || entry === null) return false;
      const candidate = entry as Partial<PurchasedKey>;
      return (
        typeof candidate.bookId === "string" &&
        (candidate.format === "PHYSICAL" || candidate.format === "DIGITAL")
      );
    });
  } catch {
    return [];
  }
}
