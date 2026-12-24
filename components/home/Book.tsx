import { ebookPriceLabel } from "@/lib/pricing";
import { BookCover } from "@/components/books/BookCover";
import type { Book } from "@prisma/client";

export type Title = Omit<Book, "digitalFileUrl"> & {
  epubReady: boolean;
};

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
  const {
    title,
    author,
    description,
    mixamPrintLink,
    mixamHardbackLink,
    epubReady: hasDigital,
  } = book;
  return (
    <div>
      <h3>{title}</h3>
      {author && <p className="author">by {author}</p>}
      <p className="copy">{description}</p>
      {(mixamPrintLink || mixamHardbackLink || hasDigital) && (
        <dl className="options" aria-label="Book formats">
          {mixamPrintLink && (
            <div className="price">
              <dt>Paperback</dt>
              <dd>Mixam</dd>
            </div>
          )}
          {mixamHardbackLink && (
            <div className="price">
              <dt>Hardback</dt>
              <dd>Mixam</dd>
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
      <button className="cta" onClick={(e) => onGrab(e.currentTarget)}>
        Grab Yours
      </button>
    </div>
  );
}
