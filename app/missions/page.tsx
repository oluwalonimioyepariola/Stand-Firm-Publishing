import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  alternates: { canonical: "/missions" },
  title: "Our Mission",
  description:
    "Why Stand Firm Publishing exists: books rooted in Scripture, written for real life, and made to last longer than a reading season.",
};

const PILLARS: { title: string; body: string }[] = [
  {
    title: "Rooted in Scripture",
    body: "Every book we publish begins and ends with the Word of God. We hold that the Bible is not merely a spiritual guide but the living Word, sufficient for the questions a believer actually carries. Our titles do not decorate a point with a verse; they build on the text.",
  },
  {
    title: "Practical Wisdom for Real Life",
    body: "Faith has to be practicable. We publish books that bridge Sunday morning and Monday morning, helping believers apply biblical principle to their relationships, their decisions, their purpose and their walk with God. No fluff, no vague spirituality — truth that can be obeyed.",
  },
  {
    title: "Eternal Impact",
    body: "We measure our work in believers strengthened rather than units sold. A renewed mind, a restored marriage, a rediscovered sense of purpose — that is the fruit we exist to cultivate. Equipping one believer well tends to reach further than the one.",
  },
  {
    title: "For Every Season of Belief",
    body: "Whether you are a new believer finding your footing or a long-standing one seeking deeper roots, there should be something here for you. Our books are written to meet a reader where they are, and then to ask them to go further.",
  },
];

export default function MissionsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Why we exist"
        title="Our Mission"
        lede="To put biblical truth and practical wisdom into the hands of ordinary believers — so that when a hard season comes, they are not moved by it."
      />

      {/* The four commitments, as an editorial list */}
      <section className="section-tight border-b border-line">
        <div className="container-page">
          <h2 className="eyebrow-muted">What we hold to</h2>

          <ol className="mt-8 md:mt-10">
            {PILLARS.map((pillar, i) => (
              <li
                key={pillar.title}
                className="border-t border-line py-8 md:grid md:grid-cols-[6rem_1fr] md:gap-10 md:py-11 lg:grid-cols-[8rem_1fr]"
              >
                <p className="eyebrow tnum md:pt-1.5">
                  {String(i + 1).padStart(2, "0")}
                </p>

                <div className="mt-3 md:mt-0">
                  <h3 className="display-3">{pillar.title}</h3>
                  <p className="editorial mt-4 max-w-[68ch]">{pillar.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Inverted band — scripture */}
      <section className="bg-paper-50 text-paper-ink">
        <div className="container-page section">
          <div className="grid gap-12 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:gap-20">
            <div>
              <p className="font-sans text-[0.6875rem] font-semibold tracking-[0.16em] text-[#8a6d2f] uppercase">
                The standard we edit to
              </p>

              <blockquote className="mt-6">
                <p className="font-serif text-[clamp(1.6rem,3.4vw,2.5rem)] leading-[1.18] font-normal tracking-[-0.015em] text-paper-ink">
                  &ldquo;Thy word is a lamp unto my feet, and a light unto my
                  path.&rdquo;
                </p>
                <footer className="mt-5 font-sans text-[0.75rem] font-semibold tracking-[0.16em] text-[#6b6659] uppercase">
                  Psalm 119:105
                </footer>
              </blockquote>
            </div>

            <div className="max-w-md">
              <p className="text-[1.0625rem] leading-[1.7] text-[#33353d]">
                A lamp shows the next step, not the whole road. That is roughly how we
                think about a book: clear enough to act on tonight, and honest enough
                that it still holds in a year.
              </p>
              <p className="mt-5 text-[1.0625rem] leading-[1.7] text-[#33353d]">
                So every manuscript is read against the text it claims to teach, edited
                for plainness rather than polish, and cut wherever it flatters the
                reader instead of helping them.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet close */}
      <section className="section-tight">
        <div className="container-page">
          <div className="flex flex-col items-start gap-7 md:flex-row md:items-center md:justify-between">
            <div className="max-w-lg">
              <h2 className="display-3">See whether the books bear it out.</h2>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-fg-muted">
                Paperback and ebook editions, posted or delivered from the UK. Read a
                sample before you decide.
              </p>
            </div>
            <Button size="lg" asChild>
              <Link href="/books">
                Browse the Catalogue
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
