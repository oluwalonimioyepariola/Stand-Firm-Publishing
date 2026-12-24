import { isPrintLink } from "./printlink";
import type { Book } from "@prisma/client";
import type { Title } from "@/components/home/Book";
import { isEpubReady } from "./ebooks";

export function publicBook({
  digitalFileUrl,
  mixamPrintLink,
  ...book
}: Book): Title {
  return {
    ...book,
    epubReady: isEpubReady({ ...book, digitalFileUrl }),
    mixamPrintLink:
      book.hasPhysical && isPrintLink(mixamPrintLink) ? mixamPrintLink : null,
  };
}
