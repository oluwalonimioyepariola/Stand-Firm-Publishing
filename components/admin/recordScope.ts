import type { Prisma } from "@prisma/client";

// Relational equivalents of the overview's trade rules. A zero-price
// checkout may have a PAID entitlement or no payment record at all.
export const freeOrder: Prisma.OrderWhereInput = {
  totalAmount: 0,
  OR: [{ payment: null }, { payment: { amount: 0, status: "PAID" } }],
};
export const sale: Prisma.OrderWhereInput = {
  status: { not: "CANCELLED" },
  OR: [freeOrder, { payment: { status: "PAID", amount: { gt: 0 } } }],
};
