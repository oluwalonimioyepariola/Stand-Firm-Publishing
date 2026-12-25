import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { MAX_HERO_BOOKS } from "@/lib/hero";
import { prisma } from "@/lib/prisma";
import { BookForm } from "./BookForm";

export async function BookEditor({ id }: { id?: string }) {
  const session = await auth();
  const path = id
    ? `/admin/books/${encodeURIComponent(id)}/edit`
    : "/admin/books/new";
  if (!session?.user)
    redirect("/auth/signin?callbackUrl=" + encodeURIComponent(path));
  if (!isAdminEmail(session.user.email)) redirect("/");

  const [record, lineup, categories] = await Promise.all([
    id
      ? prisma.book.findUnique({
          where: { id },
          select: {
            id: true,
            updatedAt: true,
            title: true,
            subtitle: true,
            author: true,
            category: true,
            description: true,
            isbn: true,
            language: true,
            publishedAt: true,
            visibility: true,
            coverImage: true,
            releaseBackground: true,
            extraImages: true,
            digitalFileUrl: true,
            mixamPrintLink: true,
            mixamHardbackLink: true,
            amazonLink: true,
            appleBooksLink: true,
            googleBooksLink: true,
            isFeatured: true,
            isNewRelease: true,
            heroPosition: true,
          },
        })
      : null,
    prisma.book.findMany({
      where: { heroPosition: { not: null } },
      orderBy: { heroPosition: "asc" },
      select: { id: true, title: true },
    }),
    prisma.category.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  if (id && (!record || record.visibility === "deleted")) notFound();

  function editorData() {
    if (!record) return;
    const { digitalFileUrl, ...fields } = record;
    return { ...fields, hasFile: Boolean(digitalFileUrl) };
  }
  return (
    <BookForm
      key={id}
      book={editorData()}
      lineup={lineup}
      capacity={MAX_HERO_BOOKS}
      categories={categories}
    />
  );
}
