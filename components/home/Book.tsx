import { linkFields } from "@/lib/printlink";
import { ebookPriceLabel } from "@/lib/pricing";
import { BookCover } from "@/components/books/BookCover";
import { formatPrice } from "@/lib/utils";
import type { Book } from "@prisma/client";

export type Title = Omit<Book, "digitalFileUrl"> & {
  epubReady: boolean;
  paperback: number | null;
};

export function hasOptions(book: Title) {
  return (
    book.epubReady ||
    book.paperback !== null ||
    linkFields.some(({ key }) => !!book[key])
  );
}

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
        key={book.id}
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
  onGrab,
}: {
  book: Title;
  onGrab: (source: HTMLButtonElement) => void;
}) {
  const { title, author, description, paperback, epubReady: hasDigital } = book;
  return (
    <div>
      <h3>{title}</h3>
      {book.subtitle && <p>{book.subtitle}</p>}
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
              <dd>{ebookPriceLabel()}</dd>
            </div>
          )}
        </dl>
      )}
      {hasOptions(book) && (
        <button className="cta" onClick={(e) => onGrab(e.currentTarget)}>
          Grab Yours
        </button>
      )}
    </div>
  );
}
