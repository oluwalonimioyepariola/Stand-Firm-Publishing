import { publicBook } from "@/lib/public-book";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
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
  const selected = params.category;
  if (
    typeof selected === "string" &&
    selected &&
    !categories.includes(selected)
  ) {
    const renamed = await prisma.category
      .findFirst({
        where: { aliases: { has: selected }, name: { in: categories } },
        select: { name: true },
      })
      .catch(() => null);
    if (renamed) {
      const query = toSearchParams(params);
      query.set("category", renamed.name);
      redirect("/books?" + query);
    }
  }

  return (
    <CatalogueView
      books={books.map(publicBook)}
      categories={categories}
      initialFilters={readFilters(toSearchParams(params), categories)}
    />
  );
}
