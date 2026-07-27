import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Shared header band for interior pages.
 *
 * The navbar sits transparent over the top of the page, so this band carries
 * the top padding for the whole route. It always closes with a hairline, which
 * is what separates it from the first content section below.
 *
 * `children` is a free slot for actions, meta or a table of contents.
 */
export function PageHeader({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  children?: ReactNode;
}) {
  // Long titles wrap badly at display-1 on a 390px screen.
  const long = title.length > 26;

  return (
    <header className="border-b border-line">
      <div className="container-page pt-14 pb-10 md:pt-20 md:pb-14">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}

        <h1
          className={cn(
            long ? "display-2" : "display-1",
            "max-w-[46rem]",
            eyebrow && "mt-4 md:mt-5",
          )}
        >
          {title}
        </h1>

        {lede ? <p className="lede mt-5 max-w-[42rem] md:mt-6">{lede}</p> : null}

        {children ? <div className="mt-8 md:mt-10">{children}</div> : null}
      </div>
    </header>
  );
}
