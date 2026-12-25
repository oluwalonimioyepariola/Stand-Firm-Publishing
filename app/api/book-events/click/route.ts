import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { linkFields, validBookLink } from "@/lib/printlink";
import { publishedBooks } from "@/lib/queries";

const activation = z
  .object({
    id: z.string().uuid(),
    bookId: z.string().min(1).max(128),
    provider: z.string().max(32),
  })
  .strict();

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (
    (site && site !== "same-origin") ||
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length")) > 1024
  )
    return new Response(null, { status: 403 });

  const parsed = activation.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { id, bookId, provider } = parsed.data;
  const field = linkFields.find(({ key }) => key === provider);
  if (!field) return new Response(null, { status: 400 });
  const book = await prisma.book.findUnique({
    where: { id: bookId, ...publishedBooks() },
    select: {
      mixamPrintLink: true,
      mixamHardbackLink: true,
      amazonLink: true,
      appleBooksLink: true,
      googleBooksLink: true,
    },
  });
  if (!book || !validBookLink(field.key, book[field.key]))
    return new Response(null, { status: 404 });

  await prisma.bookEvent.createMany({
    data: [{ id, bookId, kind: "click", provider }],
    skipDuplicates: true,
  });
  return new Response(null, { status: 204 });
}
