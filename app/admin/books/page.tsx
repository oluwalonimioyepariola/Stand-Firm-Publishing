import type { Metadata } from "next";
import Link from "next/link";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BooksTable } from "@/components/admin/BooksTable";
import { formatCount, LOW_STOCK_THRESHOLD } from "@/components/admin/metrics";
import { Button } from "@/components/ui/button";
import { getAllBooks } from "@/lib/queries";

export const metadata: Metadata = { title: "Books" };
export const dynamic = "force-dynamic";

export default async function AdminBooksPage() {
  const books = await getAllBooks({ includeScheduled:true });
  const low = books.filter((book) => book.hasPhysical && book.stock < LOW_STOCK_THRESHOLD).length;

  return (
    <>
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Books"
        meta={
          <span className="tnum">
            {formatCount(books.length)} {books.length === 1 ? "title" : "titles"}
            {low > 0 && ` · ${formatCount(low)} low on stock`}
          </span>
        }
        action={
          <Button variant="brass" asChild>
            <Link href="/admin/books/new">Add a Book</Link>
          </Button>
        }
      />

      <BooksTable books={books} />
    </>
  );
}
