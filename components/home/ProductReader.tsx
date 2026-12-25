"use client";
import { useMemo } from "react";
import { hasOptions, type Title } from "./Book";
import { useReader } from "./useReader";

export function ProductReader({ book }: { book: Title }) {
  const books = useMemo(() => [book], [book]);
  const { card, open } = useReader(books);
  if (!hasOptions(book)) return <p>Currently unavailable</p>;
  return (
    <>
      <button
        className="mt-5 inline-flex min-h-12 items-center rounded-full bg-[#ffce80] px-6 font-semibold text-[#06152e]"
        data-product-grab
        aria-haspopup="dialog"
        onClick={(e) => open(book, e.currentTarget, "formats")}
      >
        Grab your copy
      </button>
      {card}
    </>
  );
}
