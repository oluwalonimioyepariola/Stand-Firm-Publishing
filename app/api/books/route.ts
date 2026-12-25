import { publicBook } from "@/lib/public-book";
import { publishedBooks } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { saveBook } from "@/lib/book-write";
export async function GET() {
  const books = await prisma.book.findMany({
    where: publishedBooks(),
    orderBy: { createdAt: "desc" },
  });
  return Response.json(books.map(publicBook));
}
export function POST(req: Request) {
  return saveBook(req);
}
