/**
 * Pricing rules in one place.
 *
 * The publisher gives the ebook away — the download is free, and readers can
 * add a gift ("buy the author a coffee") if they want to support the work.
 * `Book.digitalPrice` is therefore NOT charged; it is kept in the database as
 * the notional cover price and is not shown as a price anywhere on the site.
 */

export const EBOOK_IS_FREE = true;

/** What a digital copy actually costs before any voluntary gift. */
export const EBOOK_PRICE = 0;

/** Suggested gift amounts, in GBP. */
export const GIFT_PRESETS = [3, 5, 10] as const;

/** Stripe will not process trivial amounts; below this we simply take nothing. */
export const MIN_GIFT = 1;
export const MAX_GIFT = 500;

export const FREE_DELIVERY_THRESHOLD = 25;

export function ebookPriceLabel(): string {
  return "Free";
}

/** Normalises whatever the reader typed into a chargeable gift. */
export function normaliseGift(input: string | number | null | undefined): number {
  const value = typeof input === "number" ? input : parseFloat(String(input ?? ""));
  if (!Number.isFinite(value) || value <= 0) return 0;
  const rounded = Math.round(value * 100) / 100;
  if (rounded < MIN_GIFT) return 0;
  return Math.min(rounded, MAX_GIFT);
}
