import { BOOK_GRID_CLASS } from "@/components/books/BookGrid";
import { Skeleton } from "@/components/ui/skeleton";

/** Ten cards — two full rows at lg, one at xl. */
const PLACEHOLDERS = Array.from({ length: 10 }, (_, index) => index);

/** Uneven chip widths read as real labels rather than a loading bar. */
const CHIPS = ["w-12", "w-32", "w-28", "w-24", "w-36", "w-20"];

/**
 * Mirrors the real page's geometry exactly — same header band, same filter
 * row heights, same grid — so nothing moves when the catalogue arrives.
 */
export default function BooksLoading() {
  return (
    <div role="status" aria-label="Loading the catalogue">
      <span className="sr-only">Loading the catalogue…</span>

      <div aria-hidden="true">
        <header className="border-b border-line">
          <div className="container-page pt-14 pb-10 md:pt-20 md:pb-14">
            <Skeleton className="h-3 w-28 rounded-full" />
            <Skeleton className="mt-5 h-11 w-[min(24rem,90%)] md:h-16 md:w-[34rem]" />
            <div className="mt-6 max-w-[42rem] space-y-2.5 md:mt-7">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-[82%]" />
            </div>
            <Skeleton className="mt-8 h-4 w-20 md:mt-10" />
          </div>
        </header>

        <div className="border-b border-line">
          <div className="container-page flex flex-col gap-5 py-6 md:py-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Skeleton className="h-11 w-full sm:max-w-sm" />
              <Skeleton className="h-11 w-full sm:w-[15.5rem]" />
            </div>

            <div className="no-scrollbar -mx-5 flex gap-2 overflow-hidden px-5 py-1 md:-mx-8 md:px-8 lg:mx-0 lg:flex-wrap lg:px-0">
              {CHIPS.map((width) => (
                <Skeleton key={width} className={`h-8 shrink-0 rounded-full ${width}`} />
              ))}
            </div>
          </div>
        </div>

        <div className="container-page pt-10 pb-20 md:pt-14 md:pb-24">
          <div className={BOOK_GRID_CLASS}>
            {PLACEHOLDERS.map((index) => (
              <div key={index}>
                <Skeleton className="aspect-2/3 w-full rounded-[3px]" />
                <Skeleton className="mt-4 h-2.5 w-20 rounded-full" />
                {/* two lines — the card reserves height for a wrapping title */}
                <Skeleton className="mt-3 h-3.5 w-[88%]" />
                <Skeleton className="mt-2 h-3.5 w-[56%]" />
                <Skeleton className="mt-3.5 h-3 w-24" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
