import { z } from "zod";

/** The shape the basket posts to the checkout routes. */
export const checkoutItemSchema = z.object({
  bookId: z.string().min(1),
  title: z.string().min(1),
  author: z.string().optional().default("Andrew D. Umoren"),
  price: z.number().min(0).max(10000),
  coverImage: z.string().optional().default(""),
  format: z.enum(["PHYSICAL", "DIGITAL"]),
  quantity: z.number().int().min(1).max(50),
  slug: z.string().optional().default(""),
});

export const checkoutPayloadSchema = z.object({
  items: z.array(checkoutItemSchema).min(1, "No items"),
  format: z.enum(["PHYSICAL", "DIGITAL"]).optional(),
  email: z.string().email().optional(),
  shipping: z
    .object({
      name: z.string(),
      line1: z.string(),
      line2: z.string().nullable().optional(),
      city: z.string(),
      county: z.string().nullable().optional(),
      postcode: z.string(),
      country: z.string(),
    })
    .nullable()
    .optional(),
});

export type CheckoutItem = z.infer<typeof checkoutItemSchema>;
export type CheckoutPayload = z.infer<typeof checkoutPayloadSchema>;

export function basketTotal(items: CheckoutItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
