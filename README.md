# Stand Firm Publishing

The storefront for Stand Firm Publishing — an independent Christian publisher.
Readers browse the catalogue, buy paperbacks, and download the ebooks free; the
publisher runs the whole shop from an admin area with its own analytics.

Built with Next.js 16 (App Router), React 19, Tailwind v4, Prisma 7 on Neon
Postgres, Auth.js v5, Stripe and Resend.

---

## Getting started

```bash
npm install
cp .env.local.example .env.local   # then fill it in — see below
npx prisma generate                # generate the typed client
npx prisma db push                 # push the schema to your database
npm run db:seed                    # optional: five sample titles
npm run dev                        # http://localhost:3000
```

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (webpack — Turbopack is not used here) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:push` | Push `prisma/schema.prisma` to the database |
| `npm run db:studio` | Prisma Studio |
| `npm run db:seed` | Seed the sample catalogue |

## Environment

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Neon pooled connection string |
| `DIRECT_URL` | yes | Neon direct connection, used by migrations |
| `AUTH_SECRET` | yes | 32-byte random string. `NEXTAUTH_SECRET` is read as a fallback — keep both in step |
| `NEXTAUTH_URL` | yes | Origin of the running app |
| `NEXT_PUBLIC_SITE_URL` | **in production** | Public origin used for canonicals, `og:image` and the sitemap. Without it these fall back to `NEXT_PUBLIC_APP_URL`, which is localhost in development — link previews will not load |
| `NEXT_PUBLIC_APP_URL` | yes | App origin used for Stripe redirects |
| `ADMIN_EMAIL` | yes | Accounts allowed into `/admin`. Comma-separated for several owners, e.g. `a@x.com,b@y.com`. Matched case-insensitively |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | yes | Google sign-in |
| `STRIPE_SECRET_KEY` | yes | Payments |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | yes | Client-side Stripe |
| `STRIPE_WEBHOOK_SECRET` | yes | Verifies `/api/stripe/webhook` |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | yes | Transactional email. Without these the app degrades quietly rather than erroring |
| `UPLOADTHING_TOKEN` | yes | Cover and ebook uploads (UploadThing v7 — the older `UPLOADTHING_SECRET` is not used) |
| `SFP_PREVIEW_DATA` | no | Set to `1` to render sample content when the database is unreachable. Local design work only — never set it in production |

## How the shop works

**Paperbacks** are priced per book and paid through Stripe Checkout. Free UK
delivery over £25.

**Ebooks are free.** `Book.digitalPrice` exists in the schema but is never
charged; the rule lives in `lib/pricing.ts`. Readers may add an optional gift
("buy the author a coffee") which becomes the amount charged. A basket totalling
£0 skips Stripe entirely and goes through `/api/checkout/free`, because Stripe
cannot process a zero-value payment.

**Digital fulfilment** is in `lib/fulfilment.ts` and follows one rule: an order
is delivered the moment it is placed *if* every title in it already has a
`digitalFileUrl`. If any link is missing, nothing is emailed — the order shows
as "not yet sent" in admin until someone uploads the file and presses **Send
download links** on that order. A customer is never emailed a download that does
not exist.

**Admin** is whoever is listed in `ADMIN_EMAIL` (comma-separated). It is guarded twice: in
`middleware.ts` and again in `app/admin/layout.tsx`, so a misconfigured matcher
cannot expose it.

## Layout

```
app/
  (public pages)        home, books, missions, about, contact, legal
  books/[slug]/         book detail + buy box
  auth/                 sign in, sign up, password reset
  admin/                dashboard, books, orders, payments, customers
  api/                  checkout, stripe webhook, admin, uploadthing, auth
components/
  ui/                   shadcn primitives on the project's tokens
  books/ home/ layout/  storefront
  admin/ commerce/      admin and order UI
lib/
  queries.ts            all storefront reads, degrade to empty on failure
  analytics.ts          admin dashboard maths
  fulfilment.ts         ebook delivery rule
  pricing.ts            free-ebook and gift rules
  site.ts               canonical URL and metadata
  auth.ts               Auth.js config (JWT sessions)
```

## Design

The visual system — tokens, type scale, the rules about what not to do — is
documented in [`DESIGN.md`](./DESIGN.md). Read it before adding UI.

Two things that surprise people:

- Tailwind v4 is configured **in CSS** (`app/globals.css`), not in a
  `tailwind.config.ts`. There is no config file, by design.
- Books without uploaded artwork render a generated typographic jacket
  (`components/books/BookCover.tsx`) rather than a placeholder image. Upload a
  real cover and it takes over automatically.

## Deployment

1. Set every variable above, including `NEXT_PUBLIC_SITE_URL`.
2. Point the Stripe webhook at `https://yourdomain.com/api/stripe/webhook` and
   copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
3. Add your production origin to the Google OAuth authorised redirect URIs
   (`/api/auth/callback/google`).
4. `npx prisma db push` against the production database.
5. `npm run build`.

## Known gaps

- The checkout collects a delivery address, but Stripe also asks for one on its
  own page and the webhook records Stripe's copy. The duplicate ask can be
  removed by passing the address through session metadata.
- Postage is never charged: the Stripe session sets no `shipping_options`, so
  the total is always the line-item subtotal.
- Uploading a cover and leaving without saving orphans that file in storage;
  cleanup only runs on save.
- The legal pages (`/privacy`, `/terms`, `/delivery`) are drafts and say so.
  Have them reviewed before launch.
