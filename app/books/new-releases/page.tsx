import { hasOptions } from "@/components/home/Book";
import { publicBook } from "@/lib/public-book";
import { ebookPriceLabel } from "@/lib/pricing";
import { ReleaseBackground } from "@/components/home/ReleaseBackground";
import Link from "next/link";
import type { Metadata } from "next";
import type { Book } from "@prisma/client";
import { ArrowRight, BookOpen, Package } from "lucide-react";

import { BookCover } from "@/components/books/BookCover";
import { BookGrid } from "@/components/books/BookGrid";
import { SectionHeading } from "@/components/home/SectionHeading";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { getAllBooks } from "@/lib/queries";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  alternates: { canonical: "/books/new-releases" },
  title: "New Releases",
  description:
    "The newest titles from Stand Firm Publishing — recently published faith-building books by Andrew D. Umoren, in paperback and ebook.",
};

export const dynamic="force-dynamic";

export default async function NewReleasesPage() {
  const everything = await getAllBooks();
  const releases = everything.filter(book => book.isNewRelease);

  const newest = releases.at(0) ?? null;
  const alsoNew = releases.slice(1);

  // Fewer than two new releases: rather than an empty band, show what else is
  // recent — and say plainly that that is what it is.
  const recent =
    alsoNew.length > 0
      ? []
      : everything.filter((book) => book.id !== newest?.id).slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow="New Releases"
        title="Just Published"
        lede="The most recent titles from Stand Firm Publishing, newest first."
      >
        {newest ? (
          <p className="text-[0.8125rem] text-fg-subtle tnum">
            {releases.length} {releases.length === 1 ? "new title" : "new titles"} · latest{" "}
            {formatDate(newest.publishedAt)}
          </p>
        ) : null}
      </PageHeader>

      {newest ? (
        <NewestSpread book={newest} />
      ) : (
        <InPreparation hasCatalogue={everything.length > 0} />
      )}

      {alsoNew.length > 0 ? (
        <section className="section border-b border-line">
          <div className="container-page">
            <SectionHeading
              eyebrow="Also new"
              title="The rest of the recent shelf"
              description="Other titles added to the catalogue lately, most recent first."
            />
            <BookGrid books={alsoNew} className="mt-12" priorityCount={0} />
          </div>
        </section>
      ) : recent.length > 0 ? (
        <section className="section border-b border-line">
          <div className="container-page">
            <SectionHeading
              eyebrow="From the catalogue"
              title="Not new, but worth your evening"
              description="Explore more titles from the catalogue."
            />
            <BookGrid books={recent} className="mt-12" priorityCount={0} />
          </div>
        </section>
      ) : null}

      {newest ? <ClosingLink /> : null}
    </>
  );
}

/**
 * An editorial spread for the single newest title. Deliberately a local build
 * rather than an import of the home page's `FeaturedRelease`, so the two can
 * drift apart without one breaking the other.
 */
function NewestSpread({ book }: { book: Book }) {
  const edition = publicBook(book);
  const {paperback, epubReady} = edition;
  const blurb = book.longDescription || book.description;
  const paragraphs = blurb.split(/\n{2,}/).filter(Boolean);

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
                priority
                sizes="(max-width: 1024px) 60vw, 304px"
                className="shadow-cover-lift transition-transform duration-500 ease-out group-hover:-translate-y-2"
              />
            </Link>
          </div>

          <div className="max-w-xl">
            <p className="eyebrow">Newest title · {book.category}</p>

            <h2 className="display-2 mt-4">{book.title}</h2>

            <p className="mt-4 text-sm text-fg-subtle">
              {book.author} · published{" "}
              <time dateTime={new Date(book.publishedAt).toISOString()}>
                {formatDate(book.publishedAt)}
              </time>
            </p>

            <div className="editorial mt-6">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            {book.tags.length > 0 && (
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2">
                {book.tags.map((tag) => (
                  <li key={tag} className="flex items-center gap-2 text-[0.8125rem] text-fg-muted">
                    <span aria-hidden="true" className="size-1 rotate-45 bg-brass-500" />
                    {tag}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-line pt-7">
              {paperback !== null && <p className="flex items-center gap-2 text-sm text-fg-muted">
                <Package aria-hidden="true" className="size-4 text-fg-subtle" />
                Paperback{" "}
                <span className="font-medium text-fg tnum">{formatPrice(book.price)}</span>
              </p>}
              {epubReady ? (
                <p className="flex items-center gap-2 text-sm text-fg-muted">
                  <BookOpen aria-hidden="true" className="size-4 text-fg-subtle" />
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
              {hasOptions(edition) && <Button variant="outline" size="lg" asChild>
                <Link href={`/books/${book.slug}`}>Buying Options</Link>
              </Button>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Nothing new in print. Still a page: say so, then point somewhere useful. */
function InPreparation({ hasCatalogue }: { hasCatalogue: boolean }) {
  return (
    <section className="section-tight border-b border-line">
      <div className="container-page">
        <div className="surface-quiet px-6 py-12 sm:px-10 md:py-14">
          <div className="max-w-xl">
            <p className="eyebrow">Between titles</p>
            <h2 className="display-3 mt-4">The next book is in preparation.</h2>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-[#d6dae4]">
              Nothing has gone to print this season. When the next title is ready it
              will appear here first —{" "}
              {hasCatalogue
                ? "until then, the shelf below is everything currently available."
                : "and the catalogue will list it the same day."}
            </p>
            <div className="mt-8">
              <Button size="lg" asChild>
                <Link href="/books">
                  {hasCatalogue ? "Browse the Catalogue" : "Visit the Catalogue"}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ClosingLink() {
  return (
    <section className="section-tight">
      <div className="container-page">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <p className="lede max-w-[34rem]">
            Every title Stand Firm Publishing has in print, in one place.
          </p>
          <Link
            href="/books"
            className="focus-brass group inline-flex shrink-0 items-center gap-2 rounded-sm border-b border-line-brass pb-1 text-sm font-medium text-brass-300 transition-colors hover:border-brass-400 hover:text-brass-200"
          >
            Browse the Full Catalogue
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
