import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: "About",
  description:
    "Stand Firm Publishing is a small independent Christian publisher in the UK, founded by author Andrew D. Umoren.",
};

const FACTS: { label: string; value: string; numeric?: boolean }[] = [
  { label: "Books published", value: "5", numeric: true },
  { label: "Based in", value: "United Kingdom" },
  { label: "Years writing", value: "10+", numeric: true },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="The publisher"
        title="About Stand Firm Publishing"
        lede="A small independent press with a narrow brief: publish books that help believers stand — rooted in Scripture, plainly written, and useful on an ordinary weekday."
      />

      {/* Author spread */}
      <section id="author" className="section-tight border-b border-line">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16 xl:gap-20">
            {/* Identity block */}
            <div className="lg:sticky lg:top-28 lg:self-start">
              <div className="surface-quiet p-6 md:p-7">
                <div
                  className="flex aspect-[4/5] items-center justify-center rounded-md border border-line-brass bg-white/[0.02]"
                  aria-hidden
                >
                  <span className="font-serif  leading-none tracking-[0.06em] text-brass-300">
                    Andrew D. Umoren
                  </span>
                </div>

                <h2 className="mt-6 font-serif text-[1.375rem] leading-tight">
                  Andrew D. Umoren
                </h2>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-fg-muted">
                  Author and teacher. Founder of Stand Firm Publishing.
                </p>

                <dl className="mt-7 border-t border-line">
                  {FACTS.map((fact) => (
                    <div
                      key={fact.label}
                      className="flex items-baseline justify-between gap-4 border-b border-line py-3"
                    >
                      <dt className="text-[0.8125rem] text-fg-subtle">{fact.label}</dt>
                      <dd
                        className={
                          fact.numeric
                            ? "tnum text-[0.875rem] font-medium text-fg"
                            : "text-[0.875rem] font-medium text-fg"
                        }
                      >
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* Biography */}
            <div>
              <p className="eyebrow-muted">The Author</p>

              <div className="editorial mt-6">
                <p>
                  Andrew D. Umoren is an author, teacher and follower of Jesus Christ.
                  His writing began from a settled conviction: that the body of Christ
                  needs more than inspiration, and that lasting change comes from the
                  unchanging truth of God&apos;s Word rather than from a better mood.
                </p>
                <p>
                  His books take up what believers wrestle with in ordinary weeks —
                  divided loyalties, the cost of double-mindedness, the reach of
                  undeserved grace, and what it takes to hold ground when the pressure
                  does not lift.
                </p>
              </div>

              <blockquote className="my-9 border-l border-line-brass pl-6 md:my-11 md:pl-8">
                <p className="max-w-[46ch] font-serif text-[clamp(1.25rem,2.6vw,1.75rem)] leading-[1.3] text-[#f4f5f8]">
                  One book, read at the right moment, can change the trajectory of a
                  life. He writes with that weight — and with that hope.
                </p>
              </blockquote>

              <div className="editorial">
                <p>
                  Each title is written as a practical, Bible-based guide rather than a
                  theological treatise: something that walks alongside a reader, meeting
                  them in the question they came with instead of the one an author would
                  prefer to answer.
                </p>
                <p>
                  The result is meant to be readable by a new believer and still worth
                  the time of one who has been walking for decades — clear, unhurried,
                  and pastoral without being soft about what Scripture says.
                </p>
                <p>
                  Stand Firm Publishing exists to keep that work in print and to keep it
                  affordable. Titles are produced in paperback and ebook, sold directly
                  from this site, and posted from the UK.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Link band */}
      <section className="section-tight">
        <div className="container-page">
          <ul className="grid sm:grid-cols-2">
            <li className="border-t border-line pt-7 sm:pr-8">
              <h2 className="display-3">The catalogue</h2>
              <p className="mt-3 max-w-[42ch] text-[0.9375rem] leading-relaxed text-fg-muted">
                Every title in print, in both editions.
              </p>
              <Link
                href="/books"
                className="focus-brass group mt-5 inline-flex items-center gap-2 rounded-sm border-b border-line-brass pb-1 text-sm font-medium text-brass-300 transition-colors hover:border-brass-400 hover:text-brass-200"
              >
                Browse the Books
                <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </li>

            <li className="mt-10 border-t border-line pt-7 sm:mt-0 sm:border-l sm:pl-8">
              <h2 className="display-3">What we publish for</h2>
              <p className="mt-3 max-w-[42ch] text-[0.9375rem] leading-relaxed text-fg-muted">
                The four commitments every manuscript is held to.
              </p>
              <Link
                href="/missions"
                className="focus-brass group mt-5 inline-flex items-center gap-2 rounded-sm border-b border-line-brass pb-1 text-sm font-medium text-brass-300 transition-colors hover:border-brass-400 hover:text-brass-200"
              >
                Read Our Mission
                <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
