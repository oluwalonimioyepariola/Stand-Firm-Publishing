import { publicBook } from "@/lib/public-book";
import "./library.css";
import type { Metadata } from "next";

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

  const categories = categoriesOf(books);

  return (
    <CatalogueView
      books={books.map(publicBook)}
      categories={categories}
      initialFilters={readFilters(toSearchParams(params), categories)}
    />
  );
}
