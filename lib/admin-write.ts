import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export class Conflict extends Error {}
export type Tx = Prisma.TransactionClient;
export async function actor() {
  const session = await auth();
  return isAdminEmail(session?.user?.email) ? session?.user?.email : null;
}
export async function writeAdmin(
  req: Request,
  handler: (data: Record<string, unknown>, actor: string) => Promise<unknown>,
) {
  const user = await actor();
  if (!user)
    return Response.json(
      { error: "Administrator access required." },
      { status: 403 },
    );
  try {
    const data = z
      .record(z.string(), z.unknown())
      .parse(await req.json().catch(() => null));
    const result = await handler(data, user);
    for (const path of [
      "/",
      "/books",
      "/books/new-releases",
      "/admin",
      "/admin/books",
    ])
      revalidatePath(path);
    revalidatePath("/books/[slug]", "page");
    return Response.json(result);
  } catch (e) {
    if (e instanceof z.ZodError)
      return Response.json(
        { error: e.issues[0].path.join(".") + " " + e.issues[0].message },
        { status: 400 },
      );
    if (e instanceof Conflict)
      return Response.json({ error: e.message }, { status: 409 });
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      ["P2002", "P2034", "P2025"].includes(e.code)
    )
      return Response.json(
        {
          error:
            e.code === "P2002"
              ? "That name is already in use."
              : "The catalogue changed. Refresh and try again.",
        },
        { status: 409 },
      );
    console.error(
      "Catalogue write failed",
      e instanceof Error ? e.name : "unknown",
    );
    return Response.json(
      { error: "Could not save changes. Try again." },
      { status: 500 },
    );
  }
}
export function transaction<T>(run: (tx: Tx) => Promise<T>) {
  return prisma.$transaction(run, {
    isolationLevel: "Serializable",
    timeout: 15000,
  });
}
export async function checkCategory(tx: Tx, name: string) {
  if (name && !(await tx.category.findUnique({ where: { name } })))
    throw new Conflict("Select a current category.");
}
