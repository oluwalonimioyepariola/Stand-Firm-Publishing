import { NextRequest, NextResponse } from "next/server";
import type { OrderStatus, Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { sendOrderProcessingEmail, sendOrderDeliveredEmail } from "@/lib/email";
import { deliverDigitalOrder } from "@/lib/fulfilment";

function isAdmin(email?: string | null) {
  return isAdminEmail(email);
}

const ORDER_STATUSES: OrderStatus[] = ["PENDING", "PROCESSING", "DELIVERED", "CANCELLED"];

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as string[]).includes(value);
}

function optionalText(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

type OrderPatch = {
  status?: OrderStatus;
  adminComment?: string | null;
  trackingNumber?: string | null;
  /** Emails the download links, then stamps `digitalSentAt` and delivers. */
  sendDigital?: boolean;
};

function readPatch(body: unknown): OrderPatch {
  if (!body || typeof body !== "object") return {};
  const raw = body as Record<string, unknown>;

  return {
    status: isOrderStatus(raw.status) ? raw.status : undefined,
    adminComment: optionalText(raw.adminComment),
    trackingNumber: optionalText(raw.trackingNumber),
    sendDigital: raw.sendDigital === true || raw.markDigitalSent === true,
  };
}

/**
 * Applies the patch and — unchanged from the original behaviour — emails the
 * customer when an order moves to PROCESSING or DELIVERED.
 */
async function applyPatch(id: string, patch: OrderPatch) {
  const data: Prisma.OrderUpdateInput = { updatedAt: new Date() };
  if (patch.status !== undefined) data.status = patch.status;
  if (patch.adminComment !== undefined) data.adminComment = patch.adminComment;
  if (patch.trackingNumber !== undefined) data.trackingNumber = patch.trackingNumber;


  const order = await prisma.order.update({
    where: { id },
    data,
    include: { user: true, items: { include: { book: true } } },
  });

  if (order.user?.email && order.user?.name) {
    try {
      if (patch.status === "PROCESSING") {
        await sendOrderProcessingEmail({
          name: order.user.name,
          email: order.user.email,
          orderId: order.id,
          comment: order.adminComment ?? undefined,
        });
      } else if (patch.status === "DELIVERED") {
        await sendOrderDeliveredEmail({
          name: order.user.name,
          email: order.user.email,
          orderId: order.id,
          comment: order.adminComment ?? undefined,
        });
      }
    } catch (err) {
      console.error("Email send error:", err);
    }
  }

  return order;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!isAdmin(session?.user?.email)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { user: true, items: { include: { book: true } }, payment: true },
  });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(order);
}

/** Kept for the original contract: a full status/comment/tracking update. */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!isAdmin(session?.user?.email)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  const patch = readPatch(await req.json().catch(() => null));
  if (!patch.status) return NextResponse.json({ error: "A valid status is required" }, { status: 400 });

  const order = await applyPatch(id, patch);
  return NextResponse.json(order);
}

/**
 * Partial update. Accepts any of `status`, `adminComment`, `trackingNumber` and
 * `sendDigital`, so the admin UI can change one thing at a time.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!isAdmin(session?.user?.email)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  const patch = readPatch(await req.json().catch(() => null));
  const nothingToDo =
    patch.status === undefined &&
    patch.adminComment === undefined &&
    patch.trackingNumber === undefined &&
    !patch.sendDigital;

  if (nothingToDo) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  try {
    if (patch.sendDigital) {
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

    const rest = { ...patch, sendDigital: false };
    const changesRemain =
      rest.status !== undefined ||
      rest.adminComment !== undefined ||
      rest.trackingNumber !== undefined;

    const order = changesRemain
      ? await applyPatch(id, rest)
      : await prisma.order.findUnique({
          where: { id },
          include: { user: true, items: { include: { book: true } } },
        });

    return NextResponse.json(order);
  } catch (err) {
    console.error("Order update failed:", err);
    return NextResponse.json({ error: "The order could not be updated" }, { status: 500 });
  }
}
