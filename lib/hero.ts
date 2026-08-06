import type { Book } from "@prisma/client";

import { prisma } from "@/lib/prisma";

/**
 * The home hero shows a small display of covers, curated from the admin.
 *
 * Selection is stored as `Book.heroPosition` (1, 2 or 3) rather than a boolean,
 * so the order is explicit: slot 1 is the large centre cover, 2 and 3 flank it.
 * Slots are compacted when one is freed, so the centre is never empty.
 */
export const MAX_HERO_BOOKS = 3;

export type HeroSlotSummary = {
  used: number;
  remaining: number;
  titles: { id: string; title: string; heroPosition: number }[];
};

export async function getHeroSlots(): Promise<HeroSlotSummary> {
  try {
    const chosen = await prisma.book.findMany({
      where: { heroPosition: { not: null } },
      select: { id: true, title: true, heroPosition: true },
      orderBy: { heroPosition: "asc" },
    });

    const titles = chosen.map((book) => ({
      id: book.id,
      title: book.title,
      heroPosition: book.heroPosition as number,
    }));

    return {
      used: titles.length,
      remaining: Math.max(0, MAX_HERO_BOOKS - titles.length),
      titles,
    };
  } catch {
    return { used: 0, remaining: MAX_HERO_BOOKS, titles: [] };
  }
}

export type HeroUpdate =
  | { ok: true; heroPosition: number | null }
  | { ok: false; error: string };

/**
 * Works out the `heroPosition` for a book the admin has just toggled.
 * Returns an error rather than silently dropping someone else's slot when the
 * three places are already taken.
 */
export async function resolveHeroPosition(
  bookId: string | null,
  wanted: boolean,
): Promise<HeroUpdate> {
  const chosen = await prisma.book.findMany({
    where: { heroPosition: { not: null } },
    select: { id: true, title: true, heroPosition: true },
    orderBy: { heroPosition: "asc" },
  });

  const already = bookId ? chosen.find((book) => book.id === bookId) : undefined;

  if (!wanted) {
    if (!already) return { ok: true, heroPosition: null };

    // Close the gap so the centre slot always stays filled.
    const remaining = chosen.filter((book) => book.id !== bookId);
    await Promise.all(
      remaining.map((book, index) =>
        book.heroPosition === index + 1
          ? Promise.resolve(null)
          : prisma.book.update({
              where: { id: book.id },
              data: { heroPosition: index + 1 },
            }),
      ),
    );

    return { ok: true, heroPosition: null };
  }

  if (already) return { ok: true, heroPosition: already.heroPosition };

  if (chosen.length >= MAX_HERO_BOOKS) {
    return {
      ok: false,
      error: `The hero already shows ${MAX_HERO_BOOKS} books (${chosen
        .map((book) => book.title)
        .join(", ")}). Remove one before adding another.`,
    };
  }

  const taken = new Set(chosen.map((book) => book.heroPosition));
  const slot = [1, 2, 3].find((position) => !taken.has(position)) ?? MAX_HERO_BOOKS;

  return { ok: true, heroPosition: slot };
}

/** Ordered hero selection, or null when the admin has not curated one. */
export function orderHeroBooks(books: Book[]): Book[] {
  return [...books]
    .filter((book) => book.heroPosition != null)
    .sort((a, b) => (a.heroPosition ?? 0) - (b.heroPosition ?? 0))
    .slice(0, MAX_HERO_BOOKS);
}
