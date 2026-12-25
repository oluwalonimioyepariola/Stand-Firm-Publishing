import { publicBook } from "@/lib/public-book";
import { publishedBooks } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { saveBook } from "@/lib/book-write";
import { POST as catalogue } from "@/app/api/admin/catalogue/route";
type Context = { params: Promise<{ id: string }> };
export async function GET(req: Request, { params }: Context) {
  const book = await prisma.book.findUnique({
    where: { id: (await params).id, ...publishedBooks() },
  });
  return book
    ? Response.json(publicBook(book))
    : Response.json({ error: "Not found" }, { status: 404 });
}
export async function PUT(req: Request, { params }: Context) {
  return saveBook(req, (await params).id);
}
export async function DELETE(req: Request, { params }: Context) {
  const data = await req.json().catch(() => ({}));
  return catalogue(
    new Request(req.url, {
      method: "POST",
      body: JSON.stringify({
        ...data,
        id: (await params).id,
        action: "delete",
      }),
    }),
  );
}
