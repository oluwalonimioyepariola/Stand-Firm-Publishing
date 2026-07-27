import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * The page header row for every admin screen: one `h1`, an optional line of
 * meta, and a slot for the single primary action.
 */
export function AdminPageHeader({
  title,
  eyebrow,
  meta,
  back,
  action,
}: {
  title: string;
  eyebrow?: string;
  meta?: ReactNode;
  back?: { href: string; label: string };
  action?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back && (
          <Link
            href={back.href}
            className="focus-brass mb-4 inline-flex items-center gap-2 rounded-sm text-[0.8125rem] text-fg-muted transition-colors hover:text-brass-300"
          >
            <ArrowLeft className="size-3.5" />
            {back.label}
          </Link>
        )}

        {eyebrow && <p className="eyebrow mb-2.5">{eyebrow}</p>}

        <h1 className="display-3 text-balance">{title}</h1>

        {meta && <div className="mt-2 text-[0.875rem] text-fg-muted">{meta}</div>}
      </div>

      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </header>
  );
}
