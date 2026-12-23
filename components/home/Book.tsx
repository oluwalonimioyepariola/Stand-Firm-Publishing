import Link from "next/link";
import { BookCover } from "@/components/books/BookCover";
import { formatPrice } from "@/lib/utils";
import type { Book } from "@prisma/client";

export type Title = Pick<
  Book,
  | "slug"
  | "title"
  | "author"
  | "description"
  | "coverImage"
  | "heroPosition"
  | "isNewRelease"
  | "hasDigital"
> & { paperback: number | null };

export function Cover({
  book,
  eager = false,
}: {
  book: Title;
  eager?: boolean;
}) {
  return (
    <div className="book">
      <BookCover
        key={book.slug}
        title={book.title}
        slug={book.slug}
        author={book.author}
        coverImage={book.coverImage}
        priority={eager}
        sizes="(max-width:700px) 52vw, 325px"
      />
    </div>
  );
}
export function Details({
  book,
  modal = false,
}: {
  book: Title;
  modal?: boolean;
}) {
  const { title, author, description, paperback, hasDigital, slug } = book;
  return (
    <div>
      <h3 id={modal ? "book-title" : undefined}>{title}</h3>
      {author && <p className="author">by {author}</p>}
      <p className="copy">{description}</p>
      {(paperback !== null || hasDigital) && (
        <dl className="options" aria-label="Book prices">
          {paperback !== null && (
            <div className="price">
              <dt>Paperback</dt>
              <dd>{formatPrice(paperback)}</dd>
            </div>
          )}
          {hasDigital && (
            <div className="price">
              <dt>E-Book</dt>
              <dd>Free</dd>
            </div>
          )}
        </dl>
      )}
      <Link className="cta" href={`/books/${slug}`}>
        Grab Yours
      </Link>
    </div>
  );
}
