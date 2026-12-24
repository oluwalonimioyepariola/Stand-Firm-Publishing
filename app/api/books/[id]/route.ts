import { publicBook } from "@/lib/public-book";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isPrintLink } from "@/lib/printlink";
import { revalidatePath } from "next/cache";
import { slugify } from "@/lib/utils";
import { deleteReplacedCover, deleteUploadedFile } from "@/lib/uploads";
import { resolveHeroPosition } from "@/lib/hero";

function isAdmin(email?: string | null) {
  return isAdminEmail(email);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const book = await prisma.book.findUnique({ where: { id } });
  if (!book || book.publishedAt > new Date())
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(publicBook(book));
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!isAdmin(session?.user?.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const { showInHero, moveTo, ...data } = await req.json();
  if (data.mixamPrintLink !== undefined) {
    const link = typeof data.mixamPrintLink === "string" ? data.mixamPrintLink.trim() : data.mixamPrintLink;
    if (link !== null && link !== "" && !isPrintLink(link)) {
      return NextResponse.json({ error: "Enter a Mixam PrintLink for this book." }, { status: 400 });
    }
    data.mixamPrintLink = link || null;
  }

  const existing = await prisma.book.findUnique({
    where: { id },
    select: { coverImage: true },
  });
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Resolving first means a full hero is reported before anything is written.
  let heroPosition: number | null | undefined;
  if (showInHero !== undefined) {
    const hero = await resolveHeroPosition(id, showInHero === true);
    if (!hero.ok)
      return NextResponse.json({ error: hero.error }, { status: 409 });
    heroPosition = hero.heroPosition;
  }

  try {
    const book = await prisma.$transaction(
      async (tx) => {
        if (
          heroPosition != null &&
          Number.isInteger(moveTo) &&
          moveTo !== heroPosition
        ) {
          const other = await tx.book.findFirst({
            where: { heroPosition: moveTo },
            select: { id: true },
          });
          if (!other)
            throw new Error("Homepage position is no longer occupied");
          await tx.book.update({
            where: { id: other.id },
            data: { heroPosition },
          });
          heroPosition = moveTo;
        }
        return tx.book.update({
          where: { id },
          data: {
            ...data,
            slug: data.title ? slugify(data.title) : undefined,
            price: data.price ? parseFloat(data.price) : undefined,
            digitalPrice: data.digitalPrice
              ? parseFloat(data.digitalPrice)
              : undefined,
            stock: data.stock ? parseInt(data.stock) : undefined,
            pages: data.pages ? parseInt(data.pages) : undefined,
            heroPosition,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    // Only after the write lands: bin the cover this one replaced, so storage
    // doesn't accumulate orphans. Ebook files are deliberately left alone —
    // customers already hold those links.
    if (data.coverImage !== undefined) {
      await deleteReplacedCover(existing.coverImage, book.coverImage);
    }

    revalidatePath(`/books/${book.slug}`);
    return NextResponse.json(book);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Another book already uses that title." },
        { status: 409 },
      );
    }
    console.error("Book update failed:", error);
    return NextResponse.json(
      { error: "The book could not be saved" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!isAdmin(session?.user?.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const existing = await prisma.book.findUnique({
    where: { id },
    select: { coverImage: true, heroPosition: true },
  });

  try {
    if (existing?.heroPosition != null) {
      // Free the hero place and close the gap before the row disappears.
      await resolveHeroPosition(id, false);
    }
    await prisma.book.delete({ where: { id } });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return NextResponse.json(
        {
          error:
            "This title appears in an existing order, so it can't be deleted. Unpublish it instead.",
        },
        { status: 409 },
      );
    }
    console.error("Book delete failed:", error);
    return NextResponse.json(
      { error: "The book could not be deleted" },
      { status: 500 },
    );
  }

  // The cover is no use to anyone now. The ebook file stays: anyone who already
  // bought or downloaded it holds that URL.
  await deleteUploadedFile(existing?.coverImage);

  return NextResponse.json({ success: true });
}
