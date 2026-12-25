import {isEpubReady} from "@/lib/ebooks"
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getBookBySlug, getRelatedBooks } from "@/lib/queries";
import { OG_IMAGES, SITE, absoluteUrl } from "@/lib/site";
import { hasRealCover } from "@/components/books/BookCover";
import { BookCard } from "@/components/books/BookCard";
import { SectionHeading } from "@/components/home/SectionHeading";
import { BookDetail } from "./BookDetail";

export const dynamic="force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const book = await getBookBySlug(slug);

  if (!book) {
    return { title: "Book not found", robots: { index: false, follow: false } };
  }

  const images = hasRealCover(book.coverImage)
    ? [{ url: book.coverImage, alt: `${book.title} — book cover` }]
    : OG_IMAGES;

  return {
    title: book.title,
    description: book.description,
    alternates: { canonical: `/books/${book.slug}` },
    openGraph: {
      type: "book",
      siteName: SITE.name,
      url: absoluteUrl(`/books/${book.slug}`),
      title: `${book.title} — ${SITE.name}`,
      description: book.description,
      locale: SITE.locale,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${book.title} — ${SITE.name}`,
      description: book.description,
      images: images.map((image) => image.url),
    },
  };
}

export default async function BookDetailPage({ params }: Props) {
  const { slug } = await params;
  const book = await getBookBySlug(slug);
  if (!book) notFound();

  const related = await getRelatedBooks(book, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: book.title,
    author: { "@type": "Person", name: book.author },
    publisher: { "@type": "Organization", name: "Stand Firm Publishing" },
    description: book.description,
    numberOfPages: book.pages ?? undefined,
    isbn: book.isbn ?? undefined,
    datePublished: book.publishedAt.toISOString().slice(0, 10),
    offers: [
      book.hasPhysical && book.price > 0 && {
        "@type": "Offer",
        name: "Paperback",
        price: book.price.toFixed(2),
        priceCurrency: "GBP",
        availability:
          book.stock > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
      },
      isEpubReady(book) && {
        "@type": "Offer",
        name: "Ebook",
        price: "0.00",
        priceCurrency: "GBP",
        availability: "https://schema.org/InStock",
      },
    ].filter(Boolean),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <BookDetail key={book.id} book={book} />

      {related.length > 0 && (
        <section className="section border-t border-line">
          <div className="container-page">
            <SectionHeading
              eyebrow="Keep reading"
              title="Others in this vein"
              action={{ href: "/books", label: "All Books" }}
            />
            <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4 lg:gap-y-12">
              {related.map((item) => (
                <BookCard key={item.id} book={item} sizes="(max-width: 640px) 44vw, 240px" />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
