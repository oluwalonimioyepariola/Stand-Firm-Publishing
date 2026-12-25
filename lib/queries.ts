import { MAX_HERO_BOOKS } from "./hero";
import type { Book } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PREVIEW_BOOKS, PREVIEW_ENABLED } from "@/lib/fixtures";

/**
 * Every read goes through here so a database hiccup degrades to an empty
 * state instead of a 500 — and so design/preview mode can run without Neon.
 */
async function safe<T>(
  run: () => Promise<T>,
  fallback: T,
  previewValue?: T,
): Promise<T> {
  try {
    const result = await run();
    const empty =
      result == null || (Array.isArray(result) && result.length === 0);
    if (empty && PREVIEW_ENABLED && previewValue !== undefined)
      return previewValue;
    return result;
  } catch {
    if (PREVIEW_ENABLED && previewValue !== undefined) return previewValue;
    return fallback;
  }
}

export function publishedBooks() {
  return { visibility: "published", publishedAt: { lte: new Date() } };
}

export async function getFeaturedBooks(take = 8): Promise<Book[]> {
  return safe(
    () =>
      prisma.book.findMany({
        where: { isFeatured: true, ...publishedBooks() },
        take,
        orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
      }),
    [],
    PREVIEW_BOOKS.filter((b) => b.isFeatured).slice(0, take),
  );
}

export async function getNewReleases(take = 4): Promise<Book[]> {
  return safe(
    () =>
      prisma.book.findMany({
        where: { isNewRelease: true, ...publishedBooks() },
        take,
        orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
      }),
    [],
    PREVIEW_BOOKS.filter((b) => b.isNewRelease).slice(0, take),
  );
}

export async function getAllBooks(): Promise<Book[]> {
  return safe(
    () =>
      prisma.book.findMany({
        where: publishedBooks(),
        orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
      }),
    [],
    PREVIEW_BOOKS,
  );
}

export async function getBookBySlug(slug: string): Promise<Book | null> {
  return safe(
    () =>
      prisma.book.findUnique({
        where: { slug, ...publishedBooks() },
      }),
    null,
    PREVIEW_BOOKS.find((b) => b.slug === slug) ?? null,
  );
}

export async function getRelatedBooks(book: Book, take = 4): Promise<Book[]> {
  return safe(
    () =>
      prisma.book.findMany({
        where: {
          id: { not: book.id },
          category: book.category,
          ...publishedBooks(),
        },
        take,
        orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
      }),
    [],
    PREVIEW_BOOKS.filter((b) => b.id !== book.id).slice(0, take),
  );
}

/**
 * The hero selection, exactly as curated in the admin. No fallback: if nothing
 * is switched on, the hero shows no covers. Guessing here made the admin switch
 * look broken, because the display never changed.
 */
export async function getHeroBooks(): Promise<Book[]> {
  return safe(
    () =>
      prisma.book.findMany({
        where: {
          heroPosition: { gte: 1, lte: MAX_HERO_BOOKS },
          ...publishedBooks(),
        },
        orderBy: { heroPosition: "asc" },
        take: MAX_HERO_BOOKS,
      }),
    [],
    PREVIEW_BOOKS.filter((book) => book.heroPosition != null)
      .sort((a, b) => (a.heroPosition ?? 0) - (b.heroPosition ?? 0))
      .slice(0, MAX_HERO_BOOKS),
  );
}

export async function getBookSlugs(): Promise<
  { slug: string; updatedAt: Date }[]
> {
  return safe(
    () =>
      prisma.book.findMany({
        where: publishedBooks(),
        select: { slug: true, updatedAt: true },
      }),
    [],
    PREVIEW_BOOKS.map((b) => ({ slug: b.slug, updatedAt: b.updatedAt })),
  );
}
