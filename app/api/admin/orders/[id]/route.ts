import { z } from "zod";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { OrderStatus, Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { sendOrderProcessingEmail, sendOrderDeliveredEmail } from "@/lib/email";
import { deliverDigitalOrder } from "@/lib/fulfilment";

function isAdmin(email?: string | null) {
  return isAdminEmail(email);
}

const patchSchema = z
  .object({
    updatedAt: z.iso.datetime().optional(),
    status: z.enum(OrderStatus).optional(),
    trackingNumber: z.string().trim().max(250).nullable().optional(),
    adminComment: z.string().trim().max(10000).nullable().optional(),
    sendDigital: z.boolean().optional(),
    markDigitalSent: z.boolean().optional(),
  })
  .strict();
type OrderPatch = z.infer<typeof patchSchema>;
/**
 * Applies the patch and — unchanged from the original behaviour — emails the
 * customer when an order moves to PROCESSING or DELIVERED.
 */
async function applyPatch(id: string, patch: OrderPatch, version: Date) {
  const data: Prisma.OrderUpdateInput = {
    updatedAt: new Date(Math.max(Date.now(), version.getTime() + 1)),
  };
  if (patch.status !== undefined) data.status = patch.status;
  if (patch.adminComment !== undefined) data.adminComment = patch.adminComment;
  if (patch.trackingNumber !== undefined)
    data.trackingNumber = patch.trackingNumber;

  const order = await prisma.order.update({
    where: { id, updatedAt: version },
    data,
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
  });

  if (order.user?.email) {
    try {
      if (patch.status === "PROCESSING") {
        await sendOrderProcessingEmail({
          name: order.user.name || "friend",
          email: order.user.email,
          orderId: order.id,
          comment: order.adminComment ?? undefined,
        });
      } else if (patch.status === "DELIVERED") {
        await sendOrderDeliveredEmail({
          name: order.user.name || "friend",
          email: order.user.email,
          orderId: order.id,
          comment: order.adminComment ?? undefined,
        });
      }
    } catch (err) {
      console.error(
        "Order notification failed",
        err instanceof Error ? err.name : "unknown",
      );
      return {
        ...order,
        warning:
          "Order saved, but the notification failed. Reload before trying again.",
      };
    }
  }

  return order;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!isAdmin(session?.user?.email))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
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
      payment: true,
    },
  });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(order);
}

export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  return PATCH(req, ctx);
}
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!isAdmin(session?.user?.email))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      {
        error:
          "Invalid order update. Check the status, tracking number and comment.",
      },
      { status: 400 },
    );
  const patch = parsed.data;
  const send = patch.sendDigital || patch.markDigitalSent;
  const edit =
    patch.status !== undefined ||
    patch.adminComment !== undefined ||
    patch.trackingNumber !== undefined;
  if (
    (req.method === "PUT" && !patch.status) ||
    (!send && !edit) ||
    (send && edit)
  )
    return NextResponse.json(
      { error: "Submit a single order update or delivery." },
      { status: 400 },
    );
  const conflict = () =>
    NextResponse.json(
      { error: "This order changed. Reload and review the latest version." },
      { status: 409 },
    );
  if (!patch.updatedAt) return conflict();
  const version = new Date(patch.updatedAt);
  try {
    if (send) {
      const claimed = await prisma.order.updateMany({
        where: {
          id,
          updatedAt: version,
          status: { not: "CANCELLED" },
          payment: { status: "PAID" },
          format: "DIGITAL",
          digitalSentAt: null,
        },
        data: {
          updatedAt: new Date(Math.max(Date.now(), version.getTime() + 1)),
        },
      });
      if (!claimed.count) return conflict();
      const result = await deliverDigitalOrder(id);

      if (!result.sent) {
        if (result.reason === "missing-links") {
          return NextResponse.json(
            {
              error:
                "No download link on " +
                (result.missing ?? []).join(", ") +
                ". Add the file to the book first, then send.",
              missing: result.missing,
            },
            { status: 409 },
          );
        }
        if (result.reason === "already-sent") {
          return NextResponse.json(
            { error: "These links have already been sent." },
            { status: 409 },
          );
        }
        if (result.reason === "no-recipient") {
          return NextResponse.json(
            { error: "This order has no email address to send to." },
            { status: 409 },
          );
        }
        if (result.reason === "send-failed") {
          return NextResponse.json(
            { error: "The email could not be sent. Please try again." },
            { status: 502 },
          );
        }
        return NextResponse.json(
          { error: "This is not a digital order." },
          { status: 400 },
        );
      }
    }

    const order = send
      ? await prisma.order.findUnique({ where: { id } })
      : await applyPatch(id, patch, version);
    for (const path of [
      "/admin",
      "/admin/orders",
      "/admin/orders/" + id,
      "/admin/payments",
      "/admin/users",
      "/orders",
      "/orders/" + id,
    ])
      revalidatePath(path);
    return NextResponse.json(order);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    )
      return conflict();
    console.error(
      "Order update failed",
      error instanceof Error ? error.name : "unknown",
    );
    return NextResponse.json(
      { error: "Order update failed. Reload before retrying." },
      { status: 500 },
    );
  }
}
