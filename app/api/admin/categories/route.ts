import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  actor,
  Conflict,
  transaction,
  writeAdmin,
  checkCategory,
} from "@/lib/admin-write";
const name = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .transform((s) => s.replace(/\s+/g, " "));
const request = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), name }),
  z.object({
    action: z.literal("rename"),
    id: z.string(),
    previous: z.string(),
    name,
  }),
  z.object({
    action: z.literal("remove"),
    id: z.string(),
    previous: z.string(),
    count: z.number(),
    target: z.string(),
  }),
]);
export async function GET() {
  if (!(await actor())) return new Response(null, { status: 403 });
  const [list, usage] = await prisma.$transaction([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.book.groupBy({
      by: ["category"],
      orderBy: { category: "asc" },
      _count: true,
    }),
  ]);
  const counts = new Map(usage.map((r) => [r.category, r._count]));
  return Response.json({
    categories: list.map((c) => ({ ...c, count: counts.get(c.name) ?? 0 })),
  });
}
export function POST(req: Request) {
  return writeAdmin(req, (body) =>
    transaction(async (tx) => {
      const data = request.parse(body);
      if (data.action !== "remove") {
        const reserved = await tx.category.findFirst({
          where: { aliases: { has: data.name } },
        });
        if (
          data.name.toLowerCase() === "all" ||
          (reserved && (data.action === "add" || reserved.id !== data.id))
        )
          throw new Conflict(
            "That name is reserved by an existing catalogue filter.",
          );
      }
      if (data.action === "add")
        return tx.category.create({ data: { name: data.name } });
      const row = await tx.category.findUnique({ where: { id: data.id } });
      if (!row || row.name !== data.previous)
        throw new Conflict("This category has changed. Reopen Categories.");
      const target = data.action === "remove" ? data.target : data.name;
      if (data.action === "remove") {
        if (target === row.name)
          throw new Conflict("Choose a different category.");
        await checkCategory(tx, target);
      }
      const result = await tx.book.updateMany({
        where: { category: row.name },
        data: { category: target },
      });
      if (data.action === "remove") {
        if (result.count !== data.count)
          throw new Conflict(
            "The number of affected books changed. Reopen Categories.",
          );
        return tx.category.delete({ where: { id: row.id } });
      }
      return tx.category.update({
        where: { id: row.id },
        data: {
          name: target,
          aliases: [...new Set([...row.aliases, row.name])].filter(
            (n) => n !== target,
          ),
        },
      });
    }),
  );
}
