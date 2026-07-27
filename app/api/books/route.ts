import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

function isAdmin(email?: string | null) {
  return isAdminEmail(email);
}

export async function GET() {
  const books = await prisma.book.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(books);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!isAdmin(session?.user?.email)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const data = await req.json();
  const slug = slugify(data.title);

  const book = await prisma.book.create({
    data: {
      ...data,
      slug,
      price: parseFloat(data.price),
      digitalPrice: data.digitalPrice ? parseFloat(data.digitalPrice) : null,
      stock: parseInt(data.stock || "100"),
      pages: data.pages ? parseInt(data.pages) : null,
      tags: data.tags || [],
    },
  });

  return NextResponse.json(book, { status: 201 });
}
