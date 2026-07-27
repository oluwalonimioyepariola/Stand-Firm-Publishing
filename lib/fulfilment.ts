import { prisma } from "@/lib/prisma";
import { sendOrderConfirmedEmail } from "@/lib/email";

/**
 * Ebook fulfilment.
 *
 * The rule the publisher asked for: a digital order is delivered the moment it
 * is placed *if* every title in it already has a download link on the book
 * record. If any link is missing, nothing is emailed — the order sits as "not
 * yet sent" until the admin uploads the file and presses send on that order.
 * A customer must never receive an email promising a download we cannot give.
 */

export type DigitalReadiness = {
  isDigital: boolean;
  /** Titles in the order that still have no download link. */
  missing: string[];
  ready: boolean;
  sentAt: Date | null;
};

type OrderForFulfilment = {
  format: string;
  digitalSentAt: Date | null;
  items: { book: { title: string; digitalFileUrl: string | null } }[];
};

export function digitalReadiness(order: OrderForFulfilment): DigitalReadiness {
  const isDigital = order.format === "DIGITAL";
  const missing = isDigital
    ? order.items
        .filter((item) => !item.book.digitalFileUrl?.trim())
        .map((item) => item.book.title)
    : [];

  return {
    isDigital,
    missing,
    ready: isDigital && missing.length === 0,
    sentAt: order.digitalSentAt,
  };
}

export type DeliveryResult =
  | { sent: true }
  | { sent: false; reason: "not-digital" | "already-sent" | "missing-links" | "no-recipient" | "send-failed"; missing?: string[] };

/**
 * Emails the download links for a digital order and marks it delivered.
 * Safe to call more than once — a delivered order is not emailed twice.
 */
export async function deliverDigitalOrder(orderId: string): Promise<DeliveryResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: true, items: { include: { book: true } } },
  });

  if (!order) return { sent: false, reason: "not-digital" };
  if (order.format !== "DIGITAL") return { sent: false, reason: "not-digital" };
  if (order.digitalSentAt) return { sent: false, reason: "already-sent" };

  const readiness = digitalReadiness(order);
  if (!readiness.ready) {
    return { sent: false, reason: "missing-links", missing: readiness.missing };
  }

  const email = order.user?.email ?? order.shippingEmail;
  if (!email) return { sent: false, reason: "no-recipient" };

  try {
    await sendOrderConfirmedEmail({
      name: order.user?.name || "friend",
      email,
      orderId: order.id,
      items: order.items.map((item) => ({
        title: item.book.title,
        quantity: item.quantity,
        price: item.price,
      })),
      total: order.totalAmount,
      format: "DIGITAL",
      digitalLinks: order.items.map((item) => ({
        title: item.book.title,
        // Guaranteed by the readiness check above.
        url: item.book.digitalFileUrl as string,
      })),
    });
  } catch (error) {
    console.error("Digital delivery email failed:", error);
    return { sent: false, reason: "send-failed" };
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { digitalSentAt: new Date(), status: "DELIVERED" },
  });

  return { sent: true };
}
