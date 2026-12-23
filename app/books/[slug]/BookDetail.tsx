import type { Book } from "@prisma/client";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Bookmark, Star } from "lucide-react";
import { BookCover, hasRealCover } from "@/components/books/BookCover";
import { formatDate } from "@/lib/utils";
import { isPrintLink } from "@/lib/printlink";
import { Purchase } from "./Purchase";
import s from "./book.module.css";

export function BookDetail({ book }: { book: Book }) {
  const { title, author, slug, coverImage, hasDigital, hasPhysical } = book;
  const digitalLabel =
    book.id === "preview-labour" ||
    /\.epub(?:[?#]|$)/i.test(book.digitalFileUrl ?? "")
      ? "EPUB"
      : "Ebook";
  const printLink =
    hasPhysical && isPrintLink(book.mixamPrintLink)
      ? book.mixamPrintLink
      : null;
  const formats = [hasDigital && digitalLabel, printLink && "Paperback"]
    .filter(Boolean)
    .join(", ");
  const facts = [
    ["Publisher", "Stand Firm Publishing"],
    ["Published", formatDate(book.publishedAt)],
    ["Pages", book.pages],
    ["ISBN", book.isbn],
    ["Formats", formats || "Unavailable"],
  ];
  return (
    <div className={s.shell}>
      <Link href="/books" className={s.back}>
        <ArrowLeft size={17} />
        All Books
      </Link>
      <article className={s.spread}>
        <div className={s.stage}>
          <div className={s.stickers}>
            {book.isNewRelease && (
              <span className={s.sticker + " " + s.release}>
                <Bookmark />
                New Release
              </span>
            )}
            {book.isFeatured && (
              <span className={s.sticker + " " + s.featured}>
                <Star />
                Featured
              </span>
            )}
          </div>
          <div className={s.hardback}>
            <div className={s.binding} aria-hidden>
              <span>{title}</span>
            </div>
            {hasRealCover(coverImage) ? (
              <picture>
                <Image
                  className={s.jacket}
                  src={coverImage}
                  alt={title + " cover"}
                  width={1426}
                  height={2048}
                  priority
                  sizes="(max-width:760px) 264px, 348px"
                />
              </picture>
            ) : (
              <BookCover
                title={title}
                author={author}
                slug={slug}
                className="shadow-cover-lift"
              />
            )}
          </div>
        </div>
        <div className={s.copy}>
          <div className={s.category}>{book.category}</div>
          <h1>{title}</h1>
          <div className={s.byline}>
            by <span>{author}</span>
          </div>
          {slug === "stand-firm-your-labour-is-not-in-vain" && (
            <p className={s.series}>
              Stand Firm Series <span aria-hidden>·</span> Book 1
            </p>
          )}
          <div className={s.description}>
            {book.description.split(/\n+/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <Purchase
            bookId={book.id}
            title={title}
            printLink={printLink}
            hasDigital={hasDigital}
            digitalLabel={digitalLabel}
          />
          {book.longDescription && (
            <div className={s.more}>
              <details>
                <summary>About This Book</summary>
                {book.longDescription.split(/\n+/).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </details>
            </div>
          )}
          {book.tags.length > 0 && (
            <div className={s.themes}>
              Themes{" "}
              {book.tags.map((tag) => (
                <Link
                  key={tag}
                  href={{ pathname: "/books", query: { q: tag } }}
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}
        </div>
        <dl>
          {facts.map(([label, value]) =>
            value ? (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ) : null,
          )}
        </dl>
      </article>
    </div>
  );
}
