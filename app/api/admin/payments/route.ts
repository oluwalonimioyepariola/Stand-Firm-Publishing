import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

function isAdmin(email?: string | null) {
  return isAdminEmail(email);
}

export async function GET() {
  const session = await auth();
  if (!isAdmin(session?.user?.email))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      order: {
        include: {
          user: { select: { id: true, email: true, name: true } },
          items: {
            include: {
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true,
                  coverImage: true,
                  slug: true,
                },
              },
            },
          },
        },
      },
    },
  });

  return NextResponse.json(payments);
}
