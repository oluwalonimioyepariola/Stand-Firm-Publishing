import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The supplied logo has the words baked into the artwork, so the mark used here
 * is a circular crop of the illustration only (`public/logo-mark.png`) and the
 * name is set in type beside it. That keeps it legible at 24px and stops the
 * lockup from reading "Stand Firm Publishing" twice.
 */
export function LogoMark({
  className,
  size = 28,
  priority = false,
}: {
  className?: string;
  size?: number;
  priority?: boolean;
}) {
  return (
    <Image
      src="/logo-mark.png"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      priority={priority}
      className={cn(
        "shrink-0 rounded-full ring-1 ring-white/12 transition-[box-shadow,transform] duration-200",
        className,
      )}
    />
  );
}

export function Logo({
  className,
  href = "/",
  size = "default",
  showPublishing = true,
  priority = false,
}: {
  className?: string;
  href?: string | null;
  size?: "sm" | "default" | "lg";
  showPublishing?: boolean;
  priority?: boolean;
}) {
  const scale = {
    sm: { mark: 26, name: "text-[0.9375rem]", sub: "text-[0.5rem]", gap: "gap-2.5" },
    default: { mark: 32, name: "text-[1.0625rem]", sub: "text-[0.5625rem]", gap: "gap-3" },
    lg: { mark: 42, name: "text-xl", sub: "text-[0.625rem]", gap: "gap-3.5" },
  }[size];

  const content = (
    <span className={cn("group inline-flex items-center", scale.gap, className)}>
      <LogoMark
        size={scale.mark}
        priority={priority}
        className="group-hover:ring-brass-400/40"
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif font-medium tracking-[0.02em] text-[#f4f5f8]",
            scale.name,
          )}
        >
          Stand Firm
        </span>
        {showPublishing && (
          <span
            className={cn(
              "mt-[0.24em] font-sans font-semibold tracking-[0.34em] text-fg-subtle uppercase",
              scale.sub,
            )}
          >
            Publishing
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label="Stand Firm Publishing — home"
      className="focus-brass rounded-sm"
    >
      {content}
    </Link>
  );
}
