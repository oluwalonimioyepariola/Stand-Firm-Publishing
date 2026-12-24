import Link from "next/link";
import type { Book } from "@prisma/client";
import { BookCover } from "@/components/books/BookCover";
import { isPrintLink } from "@/lib/printlink";
import { cn } from "@/lib/utils";

type CardBook = Pick<
  Book,
  "title" | "slug" | "author" | "coverImage" | "category" | "hasPhysical" | "mixamPrintLink" | "mixamHardbackLink" | "hasDigital" | "isNewRelease"
>;

export function BookCard({
  book,
  priority = false,
  className,
  sizes,
}: {
  book: CardBook;
  priority?: boolean;
  className?: string;
  sizes?: string;
}) {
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
          {book.isNewRelease && <span className="mx-1.5 text-fg-subtle">·</span>}
          {book.category}
        </p>
        <h3 className="mt-1.5 line-clamp-2 min-h-[2.75em] font-serif text-[1.0625rem] leading-snug font-medium text-[#f4f5f8] transition-colors duration-200 group-hover:text-brass-200">
          {book.title}
        </h3>
        <p className="mt-1.5 flex items-baseline gap-2 text-sm text-fg-muted">
          {[book.hasPhysical && isPrintLink(book.mixamPrintLink) && "Paperback", book.hasPhysical && isPrintLink(book.mixamHardbackLink) && "Hardback", book.hasDigital && "Free ebook"].filter(Boolean).join(" · ")}
        </p>
      </div>
    </Link>
  );
}
