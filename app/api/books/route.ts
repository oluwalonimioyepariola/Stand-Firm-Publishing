import { publicBook } from "@/lib/public-book";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { resolveHeroPosition } from "@/lib/hero";
import { prisma } from "@/lib/prisma";
import { normalizeBookLinks } from "@/lib/printlink";
import { revalidatePath } from "next/cache";
import { slugify } from "@/lib/utils";

function isAdmin(email?: string | null) {
  return isAdminEmail(email);
}

export async function GET() {
  const books = await prisma.book.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(
    books.filter((book) => book.publishedAt <= new Date()).map(publicBook),
  );
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!isAdmin(session?.user?.email))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { showInHero, ...data } = await req.json();
  const linkError = normalizeBookLinks(data);
  if (linkError) return NextResponse.json({ error: linkError }, { status: 400 });
  const slug = slugify(data.title);

  const hero = await resolveHeroPosition(null, showInHero === true);
  if (!hero.ok)
    return NextResponse.json({ error: hero.error }, { status: 409 });

  const book = await prisma.book.create({
    data: {
      ...data,
      slug,
      price: parseFloat(data.price),
      digitalPrice: data.digitalPrice ? parseFloat(data.digitalPrice) : null,
      stock: parseInt(data.stock || "100"),
      pages: data.pages ? parseInt(data.pages) : null,
      tags: data.tags || [],
      heroPosition: hero.heroPosition,
    },
  });

  revalidatePath(`/books/${book.slug}`);
  return NextResponse.json(book, { status: 201 });
}
