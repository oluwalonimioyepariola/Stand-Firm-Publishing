import { MAX_HERO_BOOKS } from "./hero";
import { Conflict, type Tx } from "./admin-write";
export function assign(ids: string[], id: string, position: number | null) {
  const next = [...ids],
    from = ids.indexOf(id);
  if (position === null) return ids.filter((x) => x !== id);
  const to = Math.min(position - 1, ids.length);
  if (from === to) return next;
  if (from !== -1) {
    if (to === ids.length) next.splice(from, 1);
    else next[from] = ids[to];
  }
  next[Math.min(to, next.length)] = id;
  return next.slice(0, MAX_HERO_BOOKS);
}
export async function lineup(tx: Tx, expected?: string[]) {
  const books = await tx.book.findMany({
    where: { heroPosition: { not: null } },
    orderBy: { heroPosition: "asc" },
  });
  if (
    expected &&
    JSON.stringify(expected) !== JSON.stringify(books.map((b) => b.id))
  )
    throw new Conflict(
      "The Hero lineup changed. Refresh before replacing a title.",
    );
  return books;
}
export async function place(
  tx: Tx,
  id: string,
  position: number | null,
  expected: string[],
) {
  const current = await lineup(tx, expected);
  const next = assign(expected, id, position);
  for (const key of new Set([...expected, id])) {
    const slot = next.indexOf(key) + 1 || null;
    if (slot !== (current.find((b) => b.id === key)?.heroPosition ?? null))
      await tx.book.update({
        where: { id: key },
        data: { heroPosition: slot },
      });
  }
}
