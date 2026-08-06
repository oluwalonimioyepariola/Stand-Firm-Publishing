import Link from "next/link";
import type { Book } from "@prisma/client";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BookCover } from "@/components/books/BookCover";
import { cn } from "@/lib/utils";

const FACTS = [
  { value: "5", label: "Titles in print" },
  { value: "Paperback", label: "& ebook editions" },
  { value: "UK", label: "Independent press" },
];

export function Hero({ books }: { books: Book[] }) {
  const stack = books.slice(0, 3);
  const lead = stack[0];
  const hasCovers = stack.length > 0;

  return (
    <section className="grain relative overflow-hidden border-b border-line">
      {/* one soft light source, top right — no glow, no stars */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -right-40 h-[38rem] w-[38rem] rounded-full opacity-[0.5]"
        style={{
          background:
            "radial-gradient(circle, rgb(255 255 255 / 5%) 0%, rgb(255 255 255 / 1.5%) 45%, transparent 70%)",
        }}
      />

      <div
        className={cn(
          "container-page relative grid items-center gap-14 pt-14 pb-20 md:pt-20 md:pb-24 lg:gap-16 lg:pt-24 lg:pb-28",
          hasCovers && "lg:grid-cols-[1.05fr_0.95fr]",
        )}
      >
        <div className={cn("max-w-xl", !hasCovers && "lg:max-w-2xl")}>
          <p className="eyebrow">Independent Christian publisher</p>

          <h1 className="display-1 mt-5">
            Truth you can
            <br />
            stand on.
          </h1>

          <p className="lede mt-6 max-w-lg">
            Stand Firm Publishing produces faith-building books rooted in Scripture and
            written for real life — biblical truth, practical wisdom, eternal impact.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <Link href="/books">
                Browse the catalogue
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            {lead && (
              <Button variant="outline" size="lg" asChild>
                <Link href={`/books/${lead.slug}`}>Read the latest release</Link>
              </Button>
            )}
          </div>

          <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-7">
            {FACTS.map((fact) => (
              <div key={fact.label}>
                <dt className="sr-only">{fact.label}</dt>
                <dd>
                  <span className="block font-serif text-xl text-[#f4f5f8]">{fact.value}</span>
                  <span className="mt-1 block text-[0.75rem] leading-snug text-fg-subtle">
                    {fact.label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Cover display — a bookshop table, not a floating card */}
        {hasCovers && (
          <div className="relative mx-auto w-full max-w-[28rem] lg:max-w-none lg:justify-self-end">
            <div className="grid grid-cols-[0.78fr_1fr_0.78fr] items-end gap-3 pb-7 sm:gap-5">
              {stack[1] ? (
                <div className="rotate-[-2.5deg] transition-transform duration-500 ease-out hover:-translate-y-1.5 hover:rotate-[-1.5deg]">
                  <BookCover
                    title={stack[1].title}
                    author={stack[1].author}
                    coverImage={stack[1].coverImage}
                    slug={stack[1].slug}
                    sizes="(max-width: 640px) 28vw, 170px"
                    compact
                    className="shadow-cover"
                  />
                </div>
              ) : (
                <div />
              )}

              <div className="-translate-y-5 transition-transform duration-500 ease-out hover:-translate-y-7">
                <BookCover
                  title={stack[0].title}
                  author={stack[0].author}
                  coverImage={stack[0].coverImage}
                  slug={stack[0].slug}
                  priority
                  sizes="(max-width: 640px) 36vw, 230px"
                  className="shadow-cover-lift"
                />
              </div>

              {stack[2] ? (
                <div className="rotate-[2.5deg] transition-transform duration-500 ease-out hover:-translate-y-1.5 hover:rotate-[1.5deg]">
                  <BookCover
                    title={stack[2].title}
                    author={stack[2].author}
                    coverImage={stack[2].coverImage}
                    slug={stack[2].slug}
                    sizes="(max-width: 640px) 28vw, 170px"
                    compact
                    className="shadow-cover"
                  />
                </div>
              ) : (
                <div />
              )}
            </div>

            {/* the table edge */}
            <div className="mx-auto h-px w-[86%] bg-gradient-to-r from-transparent via-white/14 to-transparent" />
            <p className="mt-5 text-center text-[0.8125rem] text-fg-subtle">
              Written by{" "}
              <Link
                href="/about"
                className="focus-brass rounded-sm text-fg-muted underline decoration-line-strong decoration-1 underline-offset-4 transition-colors hover:text-fg"
              >
                Andrew D. Umoren
              </Link>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
