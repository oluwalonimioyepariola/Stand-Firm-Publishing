import { isPrintLink, validBookLink } from "./printlink";
import type { Book } from "@prisma/client";
import type { Title } from "@/components/home/Book";
import { isEpubReady } from "./ebooks";

export function publicBook({ digitalFileUrl, ...book }: Book): Title {
  return {
    ...book,
    epubReady: isEpubReady({ ...book, digitalFileUrl }),
    mixamPrintLink:
      book.hasPhysical && isPrintLink(book.mixamPrintLink)
        ? book.mixamPrintLink
        : null,
    mixamHardbackLink:
      book.hasPhysical && isPrintLink(book.mixamHardbackLink)
        ? book.mixamHardbackLink
        : null,
    amazonLink: validBookLink("amazonLink", book.amazonLink)
      ? book.amazonLink
      : null,
    appleBooksLink: validBookLink("appleBooksLink", book.appleBooksLink)
      ? book.appleBooksLink
      : null,
    googleBooksLink: validBookLink("googleBooksLink", book.googleBooksLink)
      ? book.googleBooksLink
      : null,
  };
}
