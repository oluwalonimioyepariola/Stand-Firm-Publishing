import type { Book } from "@prisma/client";
import type { Title } from "@/components/home/Book";
import { linkFields, validBookLink } from "./printlink";
import { MAX_HERO_BOOKS } from "./hero";
import { isEpubReady } from "./ebooks";

export function publicBook({ digitalFileUrl, ...book }: Book): Title {
  for (const { key } of linkFields) {
    if (!validBookLink(key, book[key])) book[key] = null;
  }
  if (
    book.heroPosition !== null &&
    (book.heroPosition < 1 || book.heroPosition > MAX_HERO_BOOKS)
  )
    book.heroPosition = null;
  return {
    ...book,
    epubReady: isEpubReady({ ...book, digitalFileUrl }),
    paperback:
      book.hasPhysical && book.price > 0 && book.stock > 0 ? book.price : null,
  };
}
