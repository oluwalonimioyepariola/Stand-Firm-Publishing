/**
 * One source of truth for anything that ends up in a <meta> tag.
 *
 * `NEXT_PUBLIC_APP_URL` is the localhost value during development, so the
 * production URL is resolved in order of confidence: an explicit site URL, the
 * Vercel deployment URL, the app URL, then the canonical domain. Absolute URLs
 * matter here — WhatsApp, X and iMessage will not follow a relative og:image.
 */
const FALLBACK = "https://standfirmpublishing.com";

function resolveSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXTAUTH_URL,
  ].filter(Boolean) as string[];

  const external = candidates.find((url) => !url.includes("localhost") && !url.includes("127.0.0.1"));
  return (external ?? candidates[0] ?? FALLBACK).replace(/\/+$/, "");
}

export const SITE_URL = resolveSiteUrl();

export const SITE = {
  name: "Stand Firm Publishing",
  shortName: "Stand Firm",
  url: SITE_URL,
  tagline: "Truth you can stand on.",
  description:
    "Biblical truth, practical wisdom, eternal impact. Faith-building books by Andrew D. Umoren, published to help believers stand unshaken.",
  author: "Andrew D. Umoren",
  locale: "en_GB",
  themeColor: "#000c2b",
  ogImage: "/og.png",
  ogImageSquare: "/og-square.png",
} as const;

export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Shared og:image block — 1200×630 with an explicit type, which WhatsApp needs. */
export const OG_IMAGES = [
  {
    url: SITE.ogImage,
    width: 1200,
    height: 630,
    alt: `${SITE.name} — ${SITE.tagline}`,
    type: "image/png",
  },
  {
    url: SITE.ogImageSquare,
    width: 1200,
    height: 1200,
    alt: "Stand Firm Publishing — a child above a glowing cross amid breaking waves",
    type: "image/png",
  },
];
