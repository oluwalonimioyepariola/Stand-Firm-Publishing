/**
 * The countries `app/api/stripe/checkout/route.ts` allows in
 * `shipping_address_collection`. Offering anything else at checkout would let a
 * reader fill in an address Stripe then refuses, so the list is kept in step
 * with the route by hand.
 */
export const SHIPPING_COUNTRIES = [
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "NG", name: "Nigeria" },
  { code: "GH", name: "Ghana" },
  { code: "ZA", name: "South Africa" },
] as const;

export const DEFAULT_SHIPPING_COUNTRY = "GB";

/**
 * Stripe stores the two-letter code, so an order read back from the database
 * has "GB" where a reader expects "United Kingdom". Anything unrecognised is
 * shown as stored rather than hidden.
 */
export function countryName(code?: string | null): string | null {
  const value = code?.trim();
  if (!value) return null;

  const match = SHIPPING_COUNTRIES.find(
    (country) => country.code.toLowerCase() === value.toLowerCase(),
  );
  return match ? match.name : value;
}

/**
 * Royal Mail's outward/inward pattern, loosely applied. Used only to *warn* —
 * BFPO, Crown dependency and overseas formats must never be blocked.
 */
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

export function looksLikeUkPostcode(value: string): boolean {
  return UK_POSTCODE.test(value.trim());
}
