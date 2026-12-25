import { actor } from "@/lib/admin-write";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { BookDetail } from "@/app/books/[slug]/BookDetail";
import { ReleaseBackground } from "@/components/home/ReleaseBackground";
import { BookCover } from "@/components/books/BookCover";
import Link from "next/link";
export default async function Preview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await actor())) notFound();
  const book = await prisma.book.findUnique({
    where: { id: (await params).id, visibility: { not: "deleted" } },
  });
  if (!book) notFound();
  return (
    <>
      <Link
        href={"/admin/books/" + book.id + "/edit"}
        className="inline-block mb-4 font-semibold"
      >
        Edit book
      </Link>
      <div className="relative isolate rounded-xl overflow-hidden bg-[#081d3e] text-white">
        {book.isNewRelease && (
          <div className="relative isolate flex items-center gap-6 p-8">
            <ReleaseBackground src={book.releaseBackground} />
            <div className="w-1/4 max-w-48">
              <BookCover {...book} />
            </div>
            <h2 className="text-3xl">{book.title}</h2>
          </div>
        )}
        <BookDetail book={book} />
      </div>
    </>
  );
}
