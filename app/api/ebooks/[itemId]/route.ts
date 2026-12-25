import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ebookAttachment, recordEpubResponse } from "@/lib/ebooks";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ itemId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) return new Response(null, { status: 401 });
  const { itemId } = await params;
  const item = await prisma.orderItem.findFirst({
    where: {
      id: itemId,
      format: "DIGITAL",
      order: {
        userId: session.user.id,
        status: { not: "CANCELLED" },
        payment: { status: "PAID" },
      },
    },
    select: {
      book: { select: { id: true, digitalFileUrl: true, title: true } },
    },
  });
  if (!item) return new Response(null, { status: 404 });
  // A paid entitlement survives unpublishing and uses the current manuscript.
  const response = await ebookAttachment(item.book, false);
  if (!response) return new Response(null, { status: 502 });
  if (_request.method === "GET")
    await recordEpubResponse(item.book.id, itemId, response);
  return response;
}
