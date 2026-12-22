# Stand Firm Publishing — design system

Midnight blue with sea blue surfaces, ivory headings and warm gold accents. The page is quiet; the book covers are the only loud thing on it.
If a change makes the page louder, it is wrong.

## Hard rules

- **No** gradient text, glowing shadows, twinkling stars, emoji as iconography,
  `text-transform: uppercase` on headings, or decorative background patterns.
- **One** accent: the gold of the cross (the `brass` scale). Use it for eyebrows, hairline accents, and a single
  primary action per view. Never for large fills or body text.
- Serif (`font-serif` / `display-1..3`) for headings, book titles, and pull
  quotes. Sans (`font-sans`) for UI, body copy, labels, numbers.
- Uppercase is allowed **only** in the `eyebrow` / `eyebrow-muted` utilities,
  `Badge`, the publisher wordmark, and table headers.
- Elevation comes from hairline borders (`border-line`), not drop shadows.
  `shadow-cover` / `shadow-cover-lift` are reserved for book covers.
- Motion: 150–300ms, ease-out, ≤8px of travel. Nothing loops.
- Every interactive element needs a visible focus ring (`focus-brass` or the
  ring built into `Button` / `Input`).
- Prices, counts and table figures get `tnum` (tabular figures).

## Tokens (Tailwind v4, defined in `app/globals.css`)

Colours: `ink-950 ink-900 ink-850 ink-800 ink-750 ink-700 ink-600`,
`brass-200..700`, `fg fg-muted fg-subtle`, `line line-strong line-brass`,
`paper-50 paper-100 paper-200 paper-ink`, `ok warn info bad`,
plus the shadcn semantics (`background foreground card muted primary …`).

Page background is `ink-900`. Raised surfaces: `ink-850`. Inputs: `white/[0.03]`.

Utilities: `container-page`, `section`, `section-tight`, `eyebrow`,
`eyebrow-muted`, `display-1`, `display-2`, `display-3`, `lede`, `editorial`,
`surface`, `surface-quiet`, `rule`, `focus-brass`, `grain`, `tnum`,
`no-scrollbar`.

## Components

Primitives live in `components/ui`: `Button` (variants: default, outline, brass,
secondary, ghost, destructive, link, paper; sizes sm/default/lg/xl/icon),
`Badge`, `Input`, `Textarea`, `Select` (native, styled), `Label`,
`Field`/`FieldHint`/`FieldError`, `Card*`, `Table*`, `Tabs*`, `Sheet*`,
`Dialog*`, `DropdownMenu*`, `Tooltip*`, `Separator`, `Skeleton`,
`useToast()` (sonner-backed).

Domain components: `components/books/BookCover` (typographic jacket fallback +
`hasRealCover`), `components/books/BookCard`, `components/home/SectionHeading`,
`components/brand/Logo` (shared illustration and wordmark from `public/book-logo.webp`).

## Layout

- Page width: `container-page` (max 1256px).
- Vertical rhythm: `section` between major bands, `section-tight` for minor ones,
  separated by `border-b border-line`.
- Body copy measure: ≤68ch. Ledes: ≤42rem.
- Breakpoints in use: 640 (sm), 768 (md), 1024 (lg), 1280 (xl). Test 390, 768,
  1024 and 1440.

## Data

Read through `lib/queries.ts` (never call Prisma directly in a page). Those
helpers degrade to an empty result on database failure, and to
`lib/fixtures.ts` when `SFP_PREVIEW_DATA=1`. Money is formatted with
`formatPrice` from `lib/utils.ts` (GBP), dates with `formatDate`.
