import type { OrderFormat } from "@prisma/client";

export type SummaryLine = {
  key: string;
  title: string;
  author?: string | null;
  coverImage?: string | null;
  slug?: string | null;
  format: OrderFormat;
  quantity: number;
  unitPrice: number;
};

export function formatLabel(format: OrderFormat): string {
  return format === "DIGITAL" ? "Ebook" : "Paperback";
}

export function lineTotal(line: SummaryLine): number {
  return line.unitPrice * line.quantity;
}

export function linesSubtotal(lines: SummaryLine[]): number {
  return lines.reduce((total, line) => total + lineTotal(line), 0);
}

export function linesItemCount(lines: SummaryLine[]): number {
  return lines.reduce((count, line) => count + line.quantity, 0);
}

export type DeliveryLine = { kind: "free" } | { kind: "email" };

export function deliveryForPlacedOrder(format: OrderFormat): DeliveryLine {
  return format === "DIGITAL" ? { kind: "email" } : { kind: "free" };
}

export function deliveryValueLabel(delivery: DeliveryLine): string {
  switch (delivery.kind) {
    case "free":
      return "Free";
    case "email":
      return "By email";
  }
}
