/**
 * Chart palette.
 *
 * Recharts writes colours into SVG attributes, so they cannot be Tailwind
 * classes. These literals mirror the custom properties in `app/globals.css`
 * exactly — if a token changes there, change it here.
 *
 * `.recharts-cartesian-axis-tick text` and `.recharts-cartesian-grid line` are
 * already themed in globals.css, so axes and grids need no per-chart colour.
 */
export const CHART = {
  /** --brass-400 — the single accent, used for the primary series. */
  brass: "#cdae62",
  /** --brass-200 — the rolling-average line, one step lighter. */
  brassLight: "#ecdcae",
  /** --brass-600 */
  brassDeep: "#8d6f2c",
  /** --fg */
  fg: "#e8eaf1",
  /** --fg-muted */
  fgMuted: "#9ba3b4",
  /** --fg-subtle */
  fgSubtle: "#6b7383",
  /** --ink-800 — tooltip and donut-gap surface. */
  surface: "#111725",
  /** --ink-750 */
  surfaceRaised: "#161d2c",
  /** --ink-600 */
  neutral: "#2a3446",
  /** --line, flattened for SVG stroke attributes. */
  line: "rgba(255,255,255,0.07)",
  /** --line-strong */
  lineStrong: "rgba(255,255,255,0.13)",
  /** --ok */
  ok: "#4ba97a",
  /** --warn */
  warn: "#d9a341",
  /** --info */
  info: "#6690d1",
  /** --bad */
  bad: "#d4635f",
} as const;

/** Order status → series colour. Matches the badge tones used in the tables. */
export const STATUS_COLOUR = {
  PENDING: CHART.warn,
  PROCESSING: CHART.info,
  DELIVERED: CHART.ok,
  CANCELLED: CHART.bad,
} as const;

/** Payment status → series colour. */
export const PAYMENT_COLOUR = {
  PAID: CHART.ok,
  PENDING: CHART.warn,
  REFUNDED: CHART.info,
  FAILED: CHART.bad,
} as const;

/** Format split — physical is the house colour, digital the cool one. */
export const FORMAT_COLOUR = {
  PHYSICAL: CHART.brass,
  DIGITAL: CHART.info,
} as const;

/** Tight margins: the axis labels carry the padding, not the container. */
export const CHART_MARGIN = { top: 8, right: 8, bottom: 0, left: 0 } as const;
