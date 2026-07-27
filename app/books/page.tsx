import Link from "next/link";
import type { Metadata } from "next";

import { EmptyState } from "@/components/books/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { getAllBooks } from "@/lib/queries";
import { CatalogueView } from "./CatalogueView";
import { categoriesOf, readFilters, toSearchParams } from "./catalogue";

export const metadata: Metadata = {
  alternates: { canonical: "/books" },
  title: "Books",
  description:
    "The complete Stand Firm Publishing catalogue — faith-building paperbacks and ebooks by Andrew D. Umoren. Filter by subject, search by title, or sort by price.",
};

/**
 * The query string decides what is on the shelf, so this route renders per
 * request rather than from the ISR cache. That is what makes the footer's
 * `?category=…` deep links land on the right books in the very first paint —
 * and with JavaScript off.
 */
export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [books, params] = await Promise.all([getAllBooks(), searchParams]);

  if (books.length === 0) {
    return (
      <>
        <PageHeader
          eyebrow="The catalogue"
          title="Every title in print"
          lede="Faith-building books by Andrew D. Umoren — short enough to finish, weighty enough to return to."
        />
        <div className="container-page section-tight">
          <EmptyState
            title="The shelves are being filled"
            description="No titles are listed just yet. Books appear here as soon as they go to print — please check back shortly."
            action={
              <Button variant="outline" asChild>
                <Link href="/about">About the publisher</Link>
              </Button>
            }
          />
        </div>
      </>
    );
  }

  const categories = categoriesOf(books);

  return (
    <CatalogueView
      books={books}
      categories={categories}
      initialFilters={readFilters(toSearchParams(params), categories)}
    />
  );
}
