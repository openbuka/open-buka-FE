"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { placePickupOrder } from "@/lib/vendor-identity";

const orderSchema = z.object({
  slug: z.string().startsWith("kitchen-").max(120),
  requestId: z.uuid(),
  customer: z.string().trim().min(2).max(80),
  lines: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        quantity: z.coerce.number().int().min(1).max(99),
        unitPrice: z.coerce.number().int().positive().max(99_999_999),
      }),
    )
    .min(1)
    .max(25),
});

export async function placePickupOrderAction(data: FormData) {
  const ids = data.getAll("itemId"),
    quantities = data.getAll("quantity"),
    prices = data.getAll("unitPrice");
  const order = orderSchema.safeParse({
    slug: data.get("slug"),
    requestId: data.get("requestId"),
    customer: data.get("customer"),
    lines: ids.map((id, i) => ({
      id,
      quantity: quantities[i],
      unitPrice: prices[i],
    })),
  });
  if (
    !order.success ||
    ids.length !== quantities.length ||
    ids.length !== prices.length ||
    new Set(ids).size !== ids.length
  )
    return {
      ok: false,
      error:
        "Enter your pickup name and choose a dish and quantity for each item.",
    } as const;
  const { slug, requestId, customer, lines } = order.data;
  const result = placePickupOrder(slug, requestId, customer, lines);
  if (result.ok) {
    revalidatePath("/business/" + slug);
    revalidatePath("/vendor/orders");
    revalidatePath("/vendor/dashboard");
  }
  return result;
}
