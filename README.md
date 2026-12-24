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
| `NEXT_PUBLIC_APP_URL` | yes | App origin |
| `ADMIN_EMAIL` | yes | Accounts allowed into `/admin`. Comma-separated for several owners, e.g. `a@x.com,b@y.com`. Matched case-insensitively |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | yes | Google sign-in |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | legacy only | Webhook for outstanding historical payments |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | yes | Transactional email. Without these the app degrades quietly rather than erroring |
| `UPLOADTHING_TOKEN` | yes | Cover and ebook uploads (UploadThing v7 — the older `UPLOADTHING_SECRET` is not used) |
| `SFP_PREVIEW_DATA` | no | Set to `1` to render sample content when the database is unreachable. Local design work only — never set it in production |

## How the shop works

Before deploying to an existing database, run `prisma/add-printlink.sql` once
(or use the standard Prisma schema deployment below).

Under **Admin > Books > Purchase links**, paste separate Mixam PrintLinks for paperback and hardback. Enable **Print editions** to offer them. Amazon, Apple Books and Google Books each have an independent link. Clear a field and save to disable that destination. Mixam handles print purchases regardless of local prices and stock.

Free ebooks use `POST /api/ebooks` with the book ID in `download` and the
signed-in account's `email`. The reader downloads the verified EPUB directly
and can reopen it from My Orders. New orders also trigger email delivery.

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
  api/                  ebook delivery, legacy Stripe webhook, admin, uploadthing, auth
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

1. Set the required variables above, including `NEXT_PUBLIC_SITE_URL`.
2. Add your production origin to the Google OAuth authorised redirect URIs
   (`/api/auth/callback/google`).
3. `npx prisma db push` against the production database.
4. `npm run build`.

## Known gaps

- Uploading a cover and leaving without saving orphans that file in storage;
  cleanup only runs on save.
- The legal pages (`/privacy`, `/terms`, `/delivery`) need review.
  Have them reviewed before launch.
