import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { Book } from "@prisma/client";
import { EBOOK_IS_FREE, EBOOK_PRICE } from "@/lib/pricing";
import { uploadThingKey } from "@/lib/uploads";

type Edition = Pick<
  Book,
  "hasDigital" | "digitalFileUrl" | "publishedAt" | "visibility"
>;

function managedFile(source: string | null) {
  if (!source || !uploadThingKey(source)) return null;
  const url = new URL(source);
  if (url.protocol !== "https:" || url.port || url.username || url.password)
    return null;
  if (!/^\/(?:f|a\/[\w-]+)\/[\w.-]+$/.test(url.pathname)) return null;
  return url;
}

// UploadThing keys can be extensionless. This is a catalogue hint only.
export function isEpubReady(book: Edition) {
  const url = managedFile(book.digitalFileUrl);
  return (
    EBOOK_IS_FREE &&
    EBOOK_PRICE === 0 &&
    book.visibility === "published" &&
    book.hasDigital &&
    book.publishedAt <= new Date() &&
    !!url &&
    !/\.pdf$/i.test(url.pathname)
  );
}

const maxBytes = 32 * 1024 * 1024; // bookFileUploader limit
const epubMime = "application/epub+zip";

async function readFile(url: URL) {
  const response = await fetch(url, {
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(60000),
  });
  if (
    response.status !== 200 ||
    !response.body ||
    Number(response.headers.get("content-length")) > maxBytes
  ) {
    await response.body?.cancel();
    return null;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value.slice());
  }
  return new Blob(chunks);
}

export async function ebookAttachment(
  book: Pick<Book, "title" | "digitalFileUrl">,
  epubOnly: boolean,
) {
  const url = managedFile(book.digitalFileUrl);
  if (!url) return null;
  const file = await readFile(url).catch(() => null);
  if (!file) return null;

  // EPUB's first ZIP member is the uncompressed mimetype file.
  const header = await file.slice(0, 58).text();
  const epub =
    header.startsWith("PK\x03\x04") &&
    (await file.slice(30, 58).text()) === "mimetype" + epubMime;
  if (!epub && (epubOnly || !header.startsWith("%PDF-"))) return null;
  if (epub) {
    // Reject incomplete downloads without a ZIP end-of-central-directory record.
    const tail = await file.slice(-65557).text();
    if (!tail.includes("PK\x05\x06")) return null;
  }
  const name = book.title
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .slice(0, 90);
  const filename = "book-" + name + (epub ? ".epub" : ".pdf");
  return new Response(file, {
    headers: {
      "Content-Type": epub ? epubMime : "application/pdf",
      "Content-Disposition": 'attachment; filename="' + filename + '"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

// Measure authorised EPUB responses, never email issuance, HEAD or legacy PDFs.
// Collapse immediate transport retries without retaining account or order IDs.
export async function recordEpubResponse(
  bookId: string,
  itemId: string,
  response: Response,
) {
  if (response.headers.get("content-type") !== epubMime) return;
  const bucket = Math.floor(Date.now() / 5000);
  const id = createHash("sha256")
    .update("epub:" + itemId + ":" + bucket)
    .digest("hex");
  try {
    await prisma.bookEvent.createMany({
      data: [{ id, bookId, kind: "download", provider: "epub" }],
      skipDuplicates: true,
    });
  } catch {
    console.error("EPUB response tracking failed");
  }
}
