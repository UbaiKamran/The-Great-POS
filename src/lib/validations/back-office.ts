import { z } from 'zod';
import { rupeesToPaisa } from '@/lib/money';

const optionalText = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters`).optional().transform((v) => v || null);

/** Rupees typed by a person, turned into whole paisa. */
const rupees = z.coerce.number('Enter an amount').min(0, 'Amount cannot be negative').max(1_000_000_000, 'Amount is too large').transform(rupeesToPaisa);
const positiveRupees = rupees.refine((paisa) => paisa > 0, 'Enter an amount above 0');
export const methodSchema = z.enum(['cash', 'card', 'online']);

export const partySchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, 'Enter a name').max(120),
  contact_person: optionalText(120),
  phone: optionalText(30),
  address: optionalText(255),
});

export const partyPaymentSchema = z.object({
  party_id: z.uuid(),
  amount: positiveRupees,
  method: methodSchema,
  note: optionalText(255),
});

export const expenseSchema = z.object({
  category: z.string().trim().min(2, 'Choose a category').max(60),
  amount: positiveRupees,
  note: optionalText(255),
  spent_on: z.iso.date('Choose a date'),
});

export const purchaseSchema = z.object({
  supplier_id: z.uuid('Choose a supplier'),
  bill_no: optionalText(60),
  note: optionalText(500),
  discount: rupees,
  paid: rupees,
  method: methodSchema,
  idempotency_key: z.uuid(),
  items: z.array(z.object({
    product_id: z.uuid(),
    qty: z.coerce.number().int('Quantity must be a whole number').min(1, 'Quantity must be at least 1').max(100_000),
    cost: rupees,
  })).min(1, 'Add at least one product').max(200),
});

export const settingsSchema = z.object({
  business_name: z.string().trim().min(2, 'Enter your shop name').max(120),
  address: optionalText(255),
  phone: optionalText(60),
  tax_percent: z.coerce.number().min(0, 'Tax cannot be negative').max(100, 'Tax cannot be over 100%'),
  invoice_prefix: z.string().trim().min(1, 'Enter a prefix').max(10, 'Keep the prefix under 10 characters'),
  receipt_footer: optionalText(255),
});
