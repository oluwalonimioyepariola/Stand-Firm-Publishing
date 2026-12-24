import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BookForm } from "@/components/admin/BookForm";
import { getHeroSlots } from "@/lib/hero";
import { Button } from "@/components/ui/button";
import { getAllBooks } from "@/lib/queries";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit Book" };
export const dynamic = "force-dynamic";

export default async function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const heroSlots = await getHeroSlots();

  // Read through `lib/queries` so the page degrades and previews like the rest
  // of the site. The catalogue is small enough that filtering here is cheaper
  // than a second code path.
  const books = await getAllBooks({ includeScheduled:true });
  const book = books.find((candidate) => candidate.id === id);

  if (!book) notFound();

  return (
    <>
      <AdminPageHeader
        eyebrow="Catalogue"
        title={book.title}
        back={{ href: "/admin/books", label: "Books" }}
        meta={
          <span className="tnum">
            {book.category} · {formatPrice(book.price)} · {book.stock} in stock
          </span>
        }
        action={
          <Button variant="outline" asChild>
            <Link href={`/books/${book.slug}`}>View on storefront</Link>
          </Button>
        }
      />

      <BookForm book={book} heroSlots={heroSlots} />
    </>
  );
}
