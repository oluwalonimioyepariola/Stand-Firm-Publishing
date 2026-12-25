"use client";
import { useState, useEffect, useCallback } from "react";
import type { Title } from "./Book";
import { BookDialog, type Selection } from "./BookDialog";

export function useReader(books: Title[]) {
  const [selection, select] = useState<Selection | null>(null);
  function open(
    book: Title,
    source: HTMLButtonElement,
    step: Selection["step"] = "about",
  ) {
    select({ book, source, step });
  }
  useEffect(() => {
    // A return from authentication or hosted checkout should reopen only this edition.
    const url = new URL(location.href);
    const book = books.find((b) => b.id === url.searchParams.get("book"));
    if (!book) return;
    const step = url.searchParams.get("step");
    const offset = url.searchParams.get("offset");
    const frame = requestAnimationFrame(() => {
      const source = document.querySelector<HTMLButtonElement>(
        `button[data-book-id="${CSS.escape(book.id)}"]`,
      );
      if (offset !== null)
        window.scrollTo({ top: Number(offset) || 0, behavior: "instant" });
      select({
        book,
        source:
          source ??
          document.querySelector<HTMLButtonElement>("[data-product-grab]"),
        step:
          (step === "ebook" && book.epubReady) ||
          (step === "paperback" && book.paperback !== null)
            ? step
            : "formats",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [books]);
  const close = useCallback(() => {
    const url = new URL(location.href);
    if (url.searchParams.has("book")) {
      for (const key of ["book", "step", "offset", "qty"])
        url.searchParams.delete(key);
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
    select(null);
  }, []);
  return {
    open,
    card: selection ? (
      <BookDialog selection={selection} onDismiss={close} />
    ) : null,
  };
}
