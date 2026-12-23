import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Cover jackets. Sizes are expressed in `cqw` (container width) so a jacket
 * typesets correctly at 64px in order history and at 320px in the hero.
 *
 * A publisher's catalogue should look designed before real artwork exists, so
 * titles without a cover get a typographic jacket instead of a stock photo.
 */
const SCHEMES = [
  { bg: "#101a30", edge: "#070c18", fg: "#f1f2f6", accent: "#c9a961" }, // deep navy
  { bg: "#2e1618", edge: "#170a0c", fg: "#f6efe9", accent: "#c98d6b" }, // oxblood
  { bg: "#132420", edge: "#081311", fg: "#eef2ec", accent: "#a9bd8d" }, // forest
  { bg: "#efece4", edge: "#d8d3c5", fg: "#191b22", accent: "#8a6d2f" }, // cream
  { bg: "#1f1c26", edge: "#100e15", fg: "#f1eff4", accent: "#b0a2c9" }, // slate plum
  { bg: "#231d14", edge: "#120e08", fg: "#f5f0e6", accent: "#cfa94f" }, // tobacco
] as const;

function hash(input: string) {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * The seed data shipped with stock library photos from Unsplash. Those read as
 * placeholder rather than product, so we treat them as "no cover yet".
 */
export function hasRealCover(coverImage?: string | null): boolean {
  const src = coverImage?.trim();
  if (!src) return false;
  if (src.includes("images.unsplash.com")) return false;
  return src.startsWith("http") || src.startsWith("/");
}

export function BookCover({
  title,
  author,
  coverImage,
  slug,
  className,
  sizes = "(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 260px",
  priority = false,
  compact = false,
}: {
  title: string;
  author?: string | null;
  coverImage?: string | null;
  slug?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  compact?: boolean;
}) {
  const real = hasRealCover(coverImage);
  const scheme = SCHEMES[hash(slug || title) % SCHEMES.length];
  const chars = title.length;
  // long titles step down so nothing is ever clipped
  const titleSize = chars > 30 ? 8.2 : chars > 20 ? 9.6 : 12;

  return (
    <div
      className={cn(
        "relative isolate aspect-2/3 w-full overflow-hidden rounded-[3px] bg-ink-800 @container",
        className,
      )}
    >
      {real ? (
        <Image
          src={coverImage as string}
          alt={`${title} — book cover`}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <div
          role="img"
          aria-label={`${title} by ${author || "Andrew D. Umoren"} — cover`}
          className="absolute inset-0"
          style={{
            background: `linear-gradient(158deg, ${scheme.bg} 0%, ${scheme.edge} 100%)`,
            color: scheme.fg,
          }}
        >
          <div
            className="pointer-events-none absolute inset-[6.5%]"
            style={{ border: `1px solid ${scheme.accent}40` }}
          />

          <div className="relative flex h-full flex-col justify-between px-[12%] py-[13%]">
            <p
              className="font-sans font-semibold uppercase"
              style={{
                color: scheme.accent,
                fontSize: "max(0.3rem, 3.1cqw)",
                letterSpacing: "0.26em",
                lineHeight: 1.3,
              }}
            >
              Stand Firm
            </p>

            <div>
              <span
                className="mb-[7%] block"
                style={{ width: "20%", height: 1, background: scheme.accent }}
              />
              <h3
                className="font-serif font-medium"
                style={{
                  color: scheme.fg,
                  fontSize: `${titleSize}cqw`,
                  lineHeight: 1.14,
                  letterSpacing: "-0.015em",
                  overflowWrap: "break-word",
                  hyphens: "auto",
                }}
              >
                {title}
              </h3>
            </div>

            <p
              className="font-sans font-medium uppercase"
              style={{
                color: `${scheme.fg}aa`,
                fontSize: "max(0.28rem, 2.9cqw)",
                letterSpacing: "0.2em",
                lineHeight: 1.3,
              }}
            >
              {compact ? "A. D. Umoren" : author || "Andrew D. Umoren"}
            </p>
          </div>
        </div>
      )}

      {/* spine + page edge — makes a flat rectangle read as an object */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[7%] bg-gradient-to-r from-black/45 via-black/10 to-transparent mix-blend-multiply" />
      <div className="pointer-events-none absolute inset-y-0 left-[7%] w-px bg-white/10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[2%] bg-gradient-to-l from-white/8 to-transparent" />
      <div className="pointer-events-none absolute inset-0 rounded-[3px] ring-1 ring-white/8 ring-inset" />
    </div>
  );
}
