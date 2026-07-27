import { BookCover } from "@/components/books/BookCover";

const SHELF = [
  { title: "Stand Firm! Like Hezekiah", slug: "stand-firm-like-hezekiah" },
  { title: "The Double-Minded Man", slug: "the-double-minded-man" },
  { title: "Mephibosheth", slug: "mephibosheth" },
];

/** The one paper-toned surface in the app, reused here so signing in feels like
 *  stepping into the same shop the home page opens with. */
export function AuthAside() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-paper-50 px-12 py-14 lg:flex xl:px-16">
      <p className="font-sans text-[0.6875rem] font-semibold tracking-[0.16em] text-[#8a6d2f] uppercase">
        Stand Firm Publishing
      </p>

      <blockquote className="max-w-md">
        <p className="font-serif text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.22] text-[#14161d]">
          &ldquo;Watch ye, stand fast in the faith, quit you like men, be
          strong.&rdquo;
        </p>
        <footer className="mt-5 font-sans text-[0.75rem] font-semibold tracking-[0.16em] text-[#6b6659] uppercase">
          1 Corinthians 16:13
        </footer>
      </blockquote>

      <div>
        <div className="flex items-end gap-4">
          {SHELF.map((book, i) => (
            <div
              key={book.slug}
              className="w-[7.5rem] shadow-cover"
              style={{ transform: `rotate(${(i - 1) * 2}deg)` }}
            >
              <BookCover
                title={book.title}
                slug={book.slug}
                sizes="120px"
                compact
              />
            </div>
          ))}
        </div>
        <p className="mt-7 max-w-sm text-[0.9375rem] leading-relaxed text-[#4a4c55]">
          An account keeps your orders, delivery details and ebook downloads in
          one place.
        </p>
      </div>
    </aside>
  );
}
