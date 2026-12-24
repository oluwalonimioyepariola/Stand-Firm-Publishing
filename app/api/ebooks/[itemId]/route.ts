import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ebookAttachment } from "@/lib/ebooks";

export async function GET(_request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return new Response(null, { status: 401 });
  const { itemId } = await params;
  const item = await prisma.orderItem.findFirst({
    where: {
      id: itemId,
      format: "DIGITAL",
      order: { userId: session.user.id, status: { not: "CANCELLED" }, payment: { status: "PAID" } },
    },
    select: { book: { select: { digitalFileUrl: true, title: true } } },
  });
  if (!item) return new Response(null, { status: 404 });
  return await ebookAttachment(item.book, false) ?? new Response(null, { status: 502 });
}
