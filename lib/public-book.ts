import type { Book } from "@prisma/client";
import type { Title } from "@/components/home/Book";
import { isEpubReady } from "./ebooks";

export function publicBook({ digitalFileUrl, ...book }: Book): Title {
  return {
    ...book,
    epubReady: isEpubReady({ ...book, digitalFileUrl }),
    paperback: book.hasPhysical && book.stock > 0 ? book.price : null,
  };
}
