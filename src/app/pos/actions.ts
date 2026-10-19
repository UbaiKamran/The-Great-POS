// src/app/pos/actions.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";

const checkoutSchema = z.object({
  items: z.array(
    z.object({
      product_id: z.string(),
      qty: z.coerce.number().int().positive(),
    })
  ),
  payment_method: z.enum(["cash", "card", "online"]),
  discount_paisa: z.coerce.number().int().nonnegative(),
  idempotency_key: z.string().uuid(),
});

/**
 * Server action to perform POS checkout.
 * Returns { success: true, invoice_no, total_paisa } on success
 * or { error: string } on failure with user‑friendly messages.
 */
export async function checkoutSale(payload: any) {
  const parseResult = checkoutSchema.safeParse(payload);
  if (!parseResult.success) {
    return { error: parseResult.error.issues[0]?.message || "Invalid checkout data" };
  }

  const { items, payment_method, discount_paisa, idempotency_key } = parseResult.data;

  const supabase = await createClient();

  // Prepare items as JSONB for the DB function (pass array directly)
  const p_items = items;

  const { data, error } = await supabase.rpc("create_sale", {
    p_items,
    p_payment_method: payment_method,
    p_discount_paisa: discount_paisa,
    p_idempotency_key: idempotency_key,
  });

  if (error) {
    // Log detailed error server‑side for debugging
    console.error('Checkout RPC error', {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    // The database prefixes errors with a code word, map to friendly text
    const msg = error.message as string;
    if (msg.startsWith('INSUFFICIENT_STOCK')) {
      return { error: 'Insufficient stock for selected product(s).' };
    }
    if (msg.startsWith('DISCOUNT_TOO_HIGH')) {
      return { error: 'Discount exceeds allowed limit.' };
    }
    if (msg.startsWith('INACTIVE_PRODUCT')) {
      return { error: 'One or more selected products are inactive.' };
    }
    // Fallback generic error
    return { error: 'Checkout failed. Please try again.' };
  }

  // Bust the cache so the client router.refresh() sees updated stock
  revalidatePath('/pos');

  // Expected data: { sale_id, invoice_no, total_paisa }
  return {
    success: true,
    invoice_no: data?.invoice_no,
    total_paisa: data?.total_paisa,
  };
}
