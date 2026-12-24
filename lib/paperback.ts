import { z } from "zod";
import { SHIPPING_COUNTRIES } from "@/components/commerce/countries";
import { checkoutItemSchema } from "@/lib/checkout-items";

export const paperbackLimit =
  checkoutItemSchema.shape.quantity.maxValue ?? Infinity;

export function requiresRegion(country: string) {
  return ["US", "CA", "AU"].includes(country);
}

const required = z.string().trim().min(1, "Enter a value.").max(150);
export const deliverySchema = z
  .object({
    name: required.min(2, "Enter the recipient’s full name."),
    email: z.string().trim().email("Enter a valid email address.").max(254),
    line1: required,
    line2: z.string().trim().max(150),
    city: required,
    county: z.string().trim().max(100),
    postcode: required.max(20),
    country: z
      .string()
      .refine(
        (code) => SHIPPING_COUNTRIES.some((c) => c.code === code),
        "Choose a delivery country.",
      ),
  })
  .superRefine(({ country, county, postcode }, ctx) => {
    if (requiresRegion(country) && !county) {
      ctx.addIssue({
        code: "custom",
        path: ["county"],
        message: "Enter your state or province.",
      });
    }
    const patterns: Record<string, RegExp> = {
      US: /^\d{5}(-\d{4})?$/,
      CA: /^[a-z]\d[a-z]\s?\d[a-z]\d$/i,
      AU: /^\d{4}$/,
      ZA: /^\d{4}$/,
    };
    if (patterns[country] && !patterns[country].test(postcode)) {
      ctx.addIssue({
        code: "custom",
        path: ["postcode"],
        message: "Check the postcode for this country.",
      });
    }
  });

export type Delivery = z.infer<typeof deliverySchema>;
