import type { Book } from "@prisma/client";

import { BookCard } from "@/components/books/BookCard";
import { cn } from "@/lib/utils";

/**
 * The catalogue grid: 2 up on a phone, 3 from sm, 4 from lg, 5 from xl.
 *
 * Exported as a constant as well as a component so `loading.tsx` can lay a
 * skeleton out on exactly the same geometry.
 */
export const BOOK_GRID_CLASS =
  "grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4 lg:gap-y-12 xl:grid-cols-5";

/** Matches the column count above so the browser never over-fetches a jacket. */
export const BOOK_GRID_SIZES =
  "(max-width: 640px) 44vw, (max-width: 1024px) 30vw, (max-width: 1280px) 23vw, 220px";

export function BookGrid({
  books,
  priorityCount = 2,
  sizes = BOOK_GRID_SIZES,
  className,
}: {
  books: Book[];
  /** How many jackets are worth an eager fetch — roughly one row above the fold. */
  priorityCount?: number;
  sizes?: string;
  className?: string;
}) {
  return (
    <div className={cn(BOOK_GRID_CLASS, className)}>
      {books.map((book, index) => (
        <BookCard
          key={book.id}
          book={book}
          priority={index < priorityCount}
          sizes={sizes}
        />
      ))}
    </div>
  );
}
