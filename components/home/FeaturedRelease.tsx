import { publicBook } from "@/lib/public-book";
import { ebookPriceLabel } from "@/lib/pricing";
import { ReleaseBackground } from "@/components/home/ReleaseBackground";
import Link from "next/link";
import type { Book } from "@prisma/client";
import { ArrowRight, BookOpen, Package } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BookCover } from "@/components/books/BookCover";
import { formatPrice } from "@/lib/utils";

export function FeaturedRelease({ book }: { book: Book }) {
  const {paperback, epubReady} = publicBook(book);
  const blurb = book.longDescription || book.description;

  return (
    <section className="section border-b border-line">
      <div className="container-page">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-20">
          <div className="relative isolate mx-auto w-full max-w-[19rem] lg:mx-0">
            <ReleaseBackground src={book.releaseBackground} />
            <Link href={`/books/${book.slug}`} className="focus-brass group block rounded-sm p-6">
              <BookCover
                title={book.title}
                author={book.author}
                coverImage={book.coverImage}
                slug={book.slug}
                sizes="(max-width: 1024px) 60vw, 304px"
                className="shadow-cover-lift transition-transform duration-500 ease-out group-hover:-translate-y-2"
              />
            </Link>
          </div>

          <div className="max-w-xl">
            <p className="eyebrow">
              {book.isNewRelease ? "New Release" : "Featured Title"} · {book.category}
            </p>

            <h2 className="display-2 mt-4">{book.title}</h2>

            <p className="mt-5 text-[1.0625rem] leading-relaxed text-[#d6dae4]">
              {blurb.length > 420 ? `${blurb.slice(0, 420).trimEnd()}…` : blurb}
            </p>

            {book.tags.length > 0 && (
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2">
                {book.tags.slice(0, 3).map((tag) => (
                  <li key={tag} className="flex items-center gap-2 text-[0.8125rem] text-fg-muted">
                    <span className="size-1 rotate-45 bg-brass-500" />
                    {tag}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-line pt-7">
              {paperback !== null && <p className="flex items-center gap-2 text-sm text-fg-muted">
                <Package className="size-4 text-fg-subtle" />
                Paperback{" "}
                <span className="font-medium text-fg tnum">{formatPrice(book.price)}</span>
              </p>}
              {epubReady ? (
                <p className="flex items-center gap-2 text-sm text-fg-muted">
                  <BookOpen className="size-4 text-fg-subtle" />
                  <span className="font-medium text-fg">{ebookPriceLabel()}</span> ebook
                </p>
              ) : null}
              {book.pages ? (
                <p className="text-sm text-fg-subtle tnum">{book.pages} pages</p>
              ) : null}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link href={`/books/${book.slug}`}>
                  Read More
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/books">See All Titles</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
