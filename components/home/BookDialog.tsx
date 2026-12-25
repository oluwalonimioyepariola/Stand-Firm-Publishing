import { useLayoutEffect, useRef, useState } from "react";
import { linkFields } from "@/lib/printlink";
import { Cover, hasOptions, type Title } from "./Book";

import { ChevronDown, Download, BookMarked } from "lucide-react";
import Image from "next/image";
import { theme } from "./theme";
import { formatPrice } from "@/lib/utils";
import { ebookPriceLabel } from "@/lib/pricing";
import { CheckoutStep } from "@/components/commerce/CheckoutStep";
import "./reader.css";

export type Selection = {
  book: Title;
  source: HTMLButtonElement | null;
  step: "about" | "formats" | "ebook" | "paperback";
};
const icons: Partial<Record<(typeof linkFields)[number]["key"], string>> = {
  amazonLink: "amazon.ico",
  appleBooksLink: "apple-books.jpg",
  googleBooksLink: "google-books.ico",
};

function trackClick(bookId: string, provider: string) {
  if (!globalThis.crypto?.randomUUID) return;
  void fetch("/api/book-events/click", {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: crypto.randomUUID(), bookId, provider }),
  }).catch(() => {});
}

export function BookDialog({
  selection,
  onDismiss,
}: {
  selection: Selection;
  onDismiss: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const dismiss = useRef(() => {});
  const { source, book } = selection;
  const [step, setStep] = useState(hasOptions(book) ? selection.step : "about");
  const choosing = step === "formats";
  const grab = useRef<HTMLButtonElement>(null);
  function back() {
    setStep("formats");
    requestAnimationFrame(() => grab.current?.focus());
  }
  function escape() {
    if (step === "about") dismiss.current();
    else if (choosing) {
      setStep("about");
      grab.current?.focus();
    } else ref.current?.querySelector<HTMLButtonElement>(".card-back")?.click();
  }
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const pages = dialog.querySelector<HTMLElement>(".pages")!;
    const portrait = dialog.querySelector<HTMLElement>(".portrait")!;
    const moving = dialog.querySelector<HTMLElement>(".moving")!;
    const veil = dialog.querySelector<HTMLElement>(".veil")!;
    const sheet = dialog.querySelector<HTMLElement>(".sheet")!;
    const original = source?.querySelector<HTMLElement>(".book") ?? portrait;
    const image = portrait.querySelector("img");
    function sample() {
      if (image?.naturalWidth) {
        theme(sheet, image);
        dialog.style.setProperty(
          "--ratio",
          String(image.naturalWidth / image.naturalHeight),
        );
      }
    }
    image?.addEventListener("load", sample);
    sample();
    const shelf = !!source?.dataset.bookId;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if (source?.style.getPropertyValue("--ratio"))
      dialog.style.setProperty(
        "--ratio",
        source.style.getPropertyValue("--ratio"),
      );
    dialog.showModal();
    let closing = false;
    let flight: Animation | undefined;
    function finish() {
      moving.hidden = true;
      portrait.style.visibility = "visible";
      dialog.classList.remove("in-flight");
      if (closing) {
        dialog.close();
        onDismiss();
      }
    }
    // Always start from the current on-screen rectangle, including when
    // Escape or rotation interrupts a flight or the reader scrolled down.
    function fly() {
      const from = (
        !moving.hidden ? moving : closing ? portrait : original
      ).getBoundingClientRect();
      if (flight) {
        flight.onfinish = null;
        flight.cancel();
      }
      source?.classList.toggle("away", shelf);
      if (!source || !shelf || reduce.matches) {
        finish();
        return;
      }
      const to = (closing ? source : portrait).getBoundingClientRect();
      if (!to.width || !from.width) {
        finish();
        return;
      }
      // Bring a portrait scrolled off the panel back from the panel edge.
      const bounds = pages.getBoundingClientRect();
      if (closing && moving.hidden)
        from.y = Math.max(from.y, bounds.top - from.height * 0.45);
      portrait.style.visibility = "hidden";
      dialog.classList.add("in-flight");
      moving.hidden = false;
      moving.style.width = to.width + "px";
      const pose = (r: DOMRect, angle: number) =>
        `translate3d(${r.left + r.width / 2}px,${r.top + r.height / 2}px,0) translate(-50%,-50%) scale(${r.width / to.width}) perspective(1100px) rotateY(${angle}deg)`;
      flight = moving.animate(
        [
          { transform: pose(from, closing ? 18 : 0) },
          { transform: pose(to, closing ? 10 : 18) },
        ],
        {
          duration: closing ? 420 : 540,
          easing: "cubic-bezier(.21,.76,.24,1)",
          fill: "both",
        },
      );
      flight.onfinish = finish;
    }
    function fade() {
      for (const el of [veil, sheet])
        el.animate(
          [
            { opacity: closing ? getComputedStyle(el).opacity : 0 },
            { opacity: closing ? 0 : 1 },
          ],
          { duration: reduce.matches ? 0 : 300, fill: "both" },
        );
    }
    dismiss.current = () => {
      if (closing) return;
      closing = true;
      fade();
      fly();
    };
    function resize() {
      if (!moving.hidden) fly();
    }
    pages.scrollTop = 0;
    fade();
    fly();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      flight?.cancel();
      image?.removeEventListener("load", sample);
      source?.classList.remove("away");
      dialog.close();
      source?.focus({ preventScroll: true });
    };
  }, [source, onDismiss]);
  return (
    <dialog
      className="reader"
      ref={ref}
      aria-labelledby="book-title"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat) escape();
        }
      }}
      onClose={(e) => {
        if (e.currentTarget.isConnected && !e.currentTarget.open) onDismiss();
      }}
      onCancel={(e) => {
        e.preventDefault();
        escape();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss.current();
      }}
    >
      <div className="veil" onClick={() => dismiss.current()} />
      <div className="sheet">
        <button
          className="close"
          aria-label="Close book details"
          onClick={() => dismiss.current()}
        >
          ×
        </button>
        <div className="pages">
          <article>
            <div className="cover-side">
              <div className="portrait">
                <Cover book={book} eager />
              </div>
            </div>
            <div className="identity">
              <h3 id="book-title">{book.title}</h3>
              {book.subtitle && <p>{book.subtitle}</p>}
              {book.isFeatured && <small>Featured</small>}
              <p className="author">by {book.author}</p>
            </div>
            {step === "ebook" || step === "paperback" ? (
              <CheckoutStep book={book} edition={step} onBack={back} />
            ) : (
              <>
                <div
                  className="synopsis"
                  tabIndex={0}
                  role="region"
                  aria-labelledby="about-book"
                >
                  <h4 id="about-book">About the book</h4>
                  {(book.longDescription?.trim() || book.description)
                    .split(/\n+/)
                    .map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                </div>
                {hasOptions(book) ? (
                  <div className={"acquire" + (choosing ? " choosing" : "")}>
                    <button
                      ref={grab}
                      className="grab"
                      aria-expanded={choosing}
                      aria-controls="editions"
                      onClick={() => setStep(choosing ? "about" : "formats")}
                    >
                      Grab your copy <ChevronDown />
                    </button>
                    <div
                      id="editions"
                      role="group"
                      aria-label="Book formats"
                      inert={!choosing}
                    >
                      <div className="format-row">
                        {book.epubReady && (
                          <button onClick={() => setStep("ebook")}>
                            <span>
                              <Download />
                            </span>
                            E-Book <strong>{ebookPriceLabel()}</strong>
                          </button>
                        )}
                        {book.paperback !== null && (
                          <button onClick={() => setStep("paperback")}>
                            <span>
                              <BookMarked />
                            </span>
                            Paperback{" "}
                            <strong>{formatPrice(book.paperback)}</strong>
                          </button>
                        )}
                        {linkFields.map(({ key, label }) => {
                          const url = book[key];
                          if (!url) return null;
                          const icon = icons[key];
                          return (
                            <a
                              key={key}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={label + " (opens in a new tab)"}
                              onClick={() => trackClick(book.id, key)}
                              onAuxClick={(event) => {
                                if (event.button === 1)
                                  trackClick(book.id, key);
                              }}
                            >
                              <span>
                                {icon ? (
                                  <Image
                                    src={"/" + icon}
                                    width={24}
                                    height={24}
                                    alt=""
                                    unoptimized
                                  />
                                ) : (
                                  <BookMarked />
                                )}
                              </span>
                              {icon ? label : label.split(" (")[0]}
                              {!icon && <strong>Mixam</strong>}
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="acquire">Currently unavailable</p>
                )}
              </>
            )}
          </article>
        </div>
      </div>
      <div className="moving" hidden aria-hidden="true">
        <Cover book={book} eager />
      </div>
    </dialog>
  );
}
