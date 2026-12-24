import type { OrderFormat } from "@prisma/client";

/**
 * Shared, framework-free helpers for anything that shows a list of books with
 * money next to them: the checkout summary, the confirmation page and the order
 * detail page all reduce to the same `SummaryLine[]`.
 *
 * Kept free of hooks and of `next/*` imports so both server and client
 * components can use it.
 */

/** The basket drawer advertises this, so checkout has to honour the same rule. */
import { FREE_DELIVERY_THRESHOLD } from "@/lib/pricing";
export { FREE_DELIVERY_THRESHOLD };

/**
 * Where checkout records which basket lines it handed to Stripe, so the
 * confirmation page can remove exactly those and leave the rest of the basket
 * intact even before the webhook has written the order.
 */
export const CHECKOUT_PENDING_KEY = "sfp-checkout-pending";

export type PurchasedKey = { bookId: string; format: OrderFormat };

export type SummaryLine = {
  /** Stable list key — `bookId-format` for basket lines, `OrderItem.id` for orders. */
  key: string;
  title: string;
  author?: string | null;
  coverImage?: string | null;
  slug?: string | null;
  format: OrderFormat;
  quantity: number;
  unitPrice: number;
};

/** Matches the basket drawer's language exactly. */
export function formatLabel(format: OrderFormat): string {
  return format === "DIGITAL" ? "Ebook" : "Paperback";
}

export function lineTotal(line: SummaryLine): number {
  return line.unitPrice * line.quantity;
}

export function linesSubtotal(lines: SummaryLine[]): number {
  return lines.reduce((total, line) => total + lineTotal(line), 0);
}

export function linesItemCount(lines: SummaryLine[]): number {
  return lines.reduce((count, line) => count + line.quantity, 0);
}

export function hasPhysicalLine(lines: SummaryLine[]): boolean {
  return lines.some((line) => line.format === "PHYSICAL");
}

/**
 * Delivery is deliberately a small union rather than a number.
 *
 * The Stripe Checkout session this project creates carries no `shipping_options`,
 * so no postage is ever added to the charge. Above the free-delivery threshold
 * that is exactly right and we can say "Free". Below it we must not invent a
 * figure and print a total the card is never charged, so we say what the basket
 * drawer says — postage is settled at checkout.
 */
export type DeliveryLine =
  | { kind: "free" }
  | { kind: "quoted-at-checkout"; shortfall: number }
  | { kind: "email" };

export function deliveryFor(lines: SummaryLine[]): DeliveryLine {
  if (!hasPhysicalLine(lines)) return { kind: "email" };

  const subtotal = linesSubtotal(lines);
  if (subtotal >= FREE_DELIVERY_THRESHOLD) return { kind: "free" };

  return {
    kind: "quoted-at-checkout",
    shortfall: FREE_DELIVERY_THRESHOLD - subtotal,
  };
}

/**
 * Delivery as it stands on an order that has already been paid for. No postage
 * is ever added to the charge, so on a paperback order "Free" is simply the
 * truth — and there is no point advising a past order about the threshold.
 */
export function deliveryForPlacedOrder(format: OrderFormat): DeliveryLine {
  return format === "DIGITAL" ? { kind: "email" } : { kind: "free" };
}

export function deliveryValueLabel(delivery: DeliveryLine): string {
  switch (delivery.kind) {
    case "free":
      return "Free";
    case "email":
      return "By email";
    case "quoted-at-checkout":
      return "At checkout";
  }
}
