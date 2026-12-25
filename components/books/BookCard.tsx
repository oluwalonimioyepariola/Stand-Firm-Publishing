import Link from "next/link";
import type { Book } from "@prisma/client";
import { BookCover } from "@/components/books/BookCover";
import { formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";

import { publicBook } from "@/lib/public-book";
import { ebookPriceLabel } from "@/lib/pricing";

export function BookCard({
  book,
  priority = false,
  className,
  sizes,
}: {
  book: Book;
  priority?: boolean;
  className?: string;
  sizes?: string;
}) {
  const { paperback, epubReady } = publicBook(book);
  return (
    <Link
      href={`/books/${book.slug}`}
      className={cn("group focus-brass block rounded-sm", className)}
    >
      <div className="relative">
        <BookCover
          title={book.title}
          author={book.author}
          coverImage={book.coverImage}
          slug={book.slug}
          priority={priority}
          sizes={sizes}
          className="shadow-cover transition-[transform,box-shadow] duration-300 ease-out group-hover:-translate-y-1.5 group-hover:shadow-cover-lift"
        />
      </div>

      <div className="mt-4 flex flex-col">
        <p className="eyebrow-muted">
          {book.isNewRelease && <span className="text-brass-400">New</span>}
          {book.isNewRelease && (
            <span className="mx-1.5 text-fg-subtle">·</span>
          )}
          {book.category}
        </p>
        <h3 className="mt-1.5 line-clamp-2 min-h-[2.75em] font-serif text-[1.0625rem] leading-snug font-medium text-[#f4f5f8] transition-colors duration-200 group-hover:text-brass-200">
          {book.title}
        </h3>
        <p className="mt-1.5 flex items-baseline gap-2 text-sm text-fg-muted">
          {paperback !== null && (
            <span className="tnum">{formatPrice(paperback)}</span>
          )}
          {epubReady && (
            <span className="text-fg-subtle">{ebookPriceLabel()} ebook</span>
          )}
        </p>
      </div>
    </Link>
  );
}
