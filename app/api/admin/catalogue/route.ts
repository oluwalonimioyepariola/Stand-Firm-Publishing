import { z } from "zod";
import {
  writeAdmin,
  transaction,
  Conflict,
  checkCategory,
} from "@/lib/admin-write";
import { place, lineup } from "@/lib/lineup";
import { MAX_HERO_BOOKS } from "@/lib/hero";
import { randomUUID } from "node:crypto";

const changes = z
  .object({
    category: z.string().max(100),
    isFeatured: z.boolean(),
    isNewRelease: z.boolean(),
  })
  .partial()
  .strict();
const fields = {
  category: true,
  isFeatured: true,
  isNewRelease: true,
  heroPosition: true,
  visibility: true,
} as const;
const schema = z.object({
  id: z.string(),
  updatedAt: z.coerce.date(),
  action: z.enum([
    "duplicate",
    "archive",
    "restore",
    "delete",
    "hero",
    "update",
  ]),
  changes: changes.optional(),
  lineup: z.array(z.string()).optional(),
  position: z.number().int().min(1).max(MAX_HERO_BOOKS).nullable().optional(),
});
const stale = "The catalogue changed. Refresh to see the latest version.";
type Snapshot = {
  id: string;
  after: string;
  before: {
    category: string;
    isFeatured: boolean;
    isNewRelease: boolean;
    heroPosition: number | null;
    visibility: string;
  };
};
export function POST(req: Request) {
  return writeAdmin(req, (body, actor) =>
    transaction(async (tx) => {
      await tx.catalogueUndo.deleteMany({
        where: { expiresAt: { lte: new Date() } },
      });
      if (body.action === "undo") {
        const token = await tx.catalogueUndo.findUnique({
          where: { id: z.string().parse(body.undo) },
        });
        if (!token || token.actor !== actor)
          throw new Conflict("Undo is no longer available.");
        const { rows, hero } = token.changes as unknown as {
          rows: Snapshot[];
          hero: string[] | null;
        };
        if (hero) await lineup(tx, hero);
        for (const row of rows) {
          await checkCategory(tx, row.before.category);
          await tx.book.update({
            where: { id: row.id, updatedAt: new Date(row.after) },
            data: row.before,
          });
        }
        await tx.catalogueUndo.delete({ where: { id: token.id } });
        return { ok: true };
      }
      const data = schema.parse(body);
      const book = await tx.book.findUnique({ where: { id: data.id } });
      if (
        !book ||
        book.visibility === "deleted" ||
        +book.updatedAt !== +data.updatedAt
      )
        throw new Conflict(stale);
      const { id } = book;
      if (data.action === "duplicate") {
        const { id: copy } = await tx.book.create({
          data: {
            title: book.title + " (copy)",
            author: book.author,
            category: book.category,
            description: book.description,
            longDescription: book.longDescription,
            language: book.language,
            subtitle: book.subtitle,
            coverImage: book.coverImage,
            extraImages: book.extraImages,
            releaseBackground: book.releaseBackground,
            tags: book.tags,
            pages: book.pages,
            price: book.price,
            digitalPrice: book.digitalPrice,
            hasPhysical: false,
            hasDigital: false,
            stock: 0,
            slug: book.slug + "-" + randomUUID(),
            visibility: "draft",
          },
        });
        return { id: copy };
      }
      const affectsHero =
        data.action === "hero" ||
        (["delete", "archive"].includes(data.action) &&
          book.heroPosition !== null);
      const before = await tx.book.findMany({
        where: {
          OR: [
            { id },
            ...(affectsHero ? [{ heroPosition: { not: null } }] : []),
          ],
        },
        select: { id: true, ...fields },
      });
      if (data.action === "update") {
        if (!data.changes || !Object.keys(data.changes).length)
          throw new Conflict("Select a change.");
        if (data.changes.category)
          await checkCategory(tx, data.changes.category);
        await tx.book.update({ where: { id }, data: data.changes });
      } else if (data.action === "hero") {
        if (data.position === undefined || !data.lineup)
          throw new Conflict(stale);
        if (
          data.position !== null &&
          (book.visibility !== "published" || book.publishedAt > new Date())
        )
          throw new Conflict(
            "Only published books can appear on the homepage.",
          );
        await place(tx, id, data.position, data.lineup);
      } else {
        if (affectsHero)
          await place(
            tx,
            id,
            null,
            data.lineup ?? (await lineup(tx)).map((x) => x.id),
          );
        const visibility =
          data.action === "delete"
            ? "deleted"
            : data.action === "archive"
              ? "archived"
              : "draft";
        await tx.book.update({ where: { id }, data: { visibility } });
      }
      const after = await tx.book.findMany({
        where: { id: { in: before.map((b) => b.id) } },
        select: { id: true, updatedAt: true },
      });
      const rows = before.map(({ id, ...before }) => ({
        id,
        before,
        after: after.find((b) => b.id === id)!.updatedAt.toISOString(),
      }));
      const hero = affectsHero ? (await lineup(tx)).map((b) => b.id) : null;
      const undo = await tx.catalogueUndo.create({
        data: {
          actor,
          changes: { rows, hero },
          expiresAt: new Date(Date.now() + 120000),
        },
      });
      return { id, undo: undo.id };
    }),
  );
}
