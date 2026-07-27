import type { Book } from "@prisma/client";
import { BookCard } from "@/components/books/BookCard";
import { SectionHeading } from "@/components/home/SectionHeading";

export function CatalogueGrid({ books }: { books: Book[] }) {
  if (books.length === 0) return null;

  return (
    <section className="section border-b border-line">
      <div className="container-page">
        <SectionHeading
          eyebrow="The catalogue"
          title="Books written to be read, marked and lived"
          description="Short enough to finish, weighty enough to return to. Each title works on its own or as part of a study group."
          action={{ href: "/books", label: "All books" }}
        />

        <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-5 lg:gap-x-8 lg:gap-y-12">
          {books.slice(0, 5).map((book, i) => (
            <BookCard
              key={book.id}
              book={book}
              priority={i < 2}
              sizes="(max-width: 640px) 44vw, (max-width: 1024px) 30vw, 240px"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
