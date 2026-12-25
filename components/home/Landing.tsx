"use client";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronsDown } from "lucide-react";
import { ReleaseBackground } from "./ReleaseBackground";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Cover, Details, type Title } from "./Book";
import { useReader } from "./useReader";
import { LibraryShelf } from "@/components/books/LibraryShelf";
import { Mission } from "./Mission";
import { connectMotion } from "./motion";

export function Landing({ books }: { books: Title[] }) {
  const root = useRef<HTMLDivElement>(null);
  const { open, card } = useReader(books);
  const [index, setIndex] = useState(0);
  const hero = books
    .filter((b) => b.heroPosition !== null)
    .sort((a, b) => Number(a.heroPosition) - Number(b.heroPosition));
  const releases = books.filter((b) => b.isNewRelease);
  const configured = hero.find((b) => b.heroPosition === 1);
  const ordered = configured?.isNewRelease
    ? [configured, ...releases.filter((b) => b !== configured)]
    : releases;
  const current = ordered.length ? ordered[index % ordered.length] : undefined;
  const nextImage =
    ordered.length > 1
      ? ordered[(index + 1) % ordered.length].releaseBackground
      : null;
  const previousImage =
    ordered.length > 1
      ? ordered[(index + ordered.length - 1) % ordered.length].releaseBackground
      : null;
  useEffect(() => {
    for (const src of new Set([nextImage, previousImage])) {
      if (src) new window.Image().src = src;
    }
  }, [nextImage, previousImage]);
  const [atWelcome, setAtWelcome] = useState(true);
  // A configured older title can occupy the welcome slot without being
  // advertised as a new release. Swap jackets while the sides are clear.
  const welcomeLead = configured ?? hero[0];
  const centre = !welcomeLead
    ? undefined
    : atWelcome
      ? welcomeLead
      : (current ?? welcomeLead);
  const sides = hero.filter((b) => b !== welcomeLead);
  const change = (delta: number) =>
    setIndex((i) => (i + delta + ordered.length) % ordered.length);
  useLayoutEffect(() => connectMotion(root.current!, setAtWelcome), [current]);
  function pick(book: Title | undefined, style: string) {
    if (!book) return <span aria-hidden="true" />;
    return (
      <button
        className={style}
        aria-label={book.title}
        aria-haspopup="dialog"
        onClick={(e) => open(book, e.currentTarget)}
      >
        <Cover book={book} eager={style !== "pick"} />
        {style === "pick" && <span className="tip">{book.title}</span>}
      </button>
    );
  }

  return (
    <>
      <div className="landing" ref={root}>
        <section className="hero" id="home">
          <div className="sea" />
          <div className="core">
            <h1>
              <Image
                alt="Stand Firm Publishing"
                src="/stand-firm.webp"
                width={900}
                height={900}
                preload
                unoptimized
              />
            </h1>
            <p className="tag">Your Labour is not in Vain in the Lord</p>
          </div>
          {centre && (
            <div className="welcome" role="group" aria-label="Featured books">
              {pick(sides[0], "volume")}
              {pick(centre, "volume")}
              {pick(sides[1], "volume")}
            </div>
          )}
          <a className="scroll" href="#new">
            Scroll to Explore
            <ChevronsDown size={23} />
          </a>
          <div className="rail">
            <a href="#home" aria-label="Home" />
            <a href="#new" aria-label="New releases" />
            <a href="#shelf" aria-label="Bookshelf" />
          </div>
        </section>
        <section id="new">
          <ReleaseBackground src={current?.releaseBackground ?? null} />
          <div className="release-heading">
            <h2>New Releases</h2>
            {current && (
              <div className="sub">
                {ordered.length > 1 && (
                  <button
                    className="step"
                    aria-label="Previous new release"
                    onClick={() => change(-1)}
                  >
                    <ChevronLeft size={18} />
                  </button>
                )}
                <span>A Must-Read</span>
                {ordered.length > 1 && (
                  <button
                    className="step"
                    aria-label="Next new release"
                    onClick={() => change(1)}
                  >
                    <ChevronRight size={18} />
                  </button>
                )}
              </div>
            )}
          </div>
          {current ? (
            <div className="feature" aria-live="polite">
              {pick(current, "display")}
              <Details
                key={current.id}
                book={current}
                onGrab={(source) => open(current, source, "formats")}
              />
            </div>
          ) : (
            <p className="sub">No new releases yet.</p>
          )}
        </section>
        <section id="shelf">
          <h2>The Bookshelf</h2>
          {books.length > 0 && (
            <>
              <p className="sub">Select a book to look inside.</p>
              <LibraryShelf books={books} onPick={open} compact />
            </>
          )}
          <Link className="cta catalogue" href="/books">
            Explore all Books
          </Link>
          <Mission />
        </section>
      </div>
      {card}
    </>
  );
}
