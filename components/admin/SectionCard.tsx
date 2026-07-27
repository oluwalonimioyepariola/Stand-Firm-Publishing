import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * A panel: hairline border, a header row with an `h2`, and an optional link on
 * the right. Used for every block on the dashboard and for the list pages, so
 * the whole admin area shares one rhythm.
 */
export function SectionCard({
  title,
  description,
  aside,
  link,
  children,
  bodyClassName,
  className,
}: {
  title: string;
  description?: string;
  aside?: ReactNode;
  link?: { href: string; label: string };
  children: ReactNode;
  bodyClassName?: string;
  className?: string;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-ink-850", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5 md:px-5">
        <div className="min-w-0">
          <h2 className="font-serif text-[1.0625rem] leading-snug font-medium text-[#f4f5f8]">
            {title}
          </h2>
          {description && <p className="mt-1 text-[0.8125rem] text-fg-subtle">{description}</p>}
        </div>

        {aside}

        {link && (
          <Link
            href={link.href}
            className="focus-brass group inline-flex shrink-0 items-center gap-1.5 rounded-sm text-[0.8125rem] font-medium text-brass-300 transition-colors hover:text-brass-200"
          >
            {link.label}
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>

      <div className={cn("flex-1", bodyClassName ?? "p-4 md:p-5")}>{children}</div>
    </section>
  );
}
