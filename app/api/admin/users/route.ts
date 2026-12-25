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

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      phone: true,
      _count: { select: { orders: true } },
    },
  });

  return NextResponse.json(users);
}
