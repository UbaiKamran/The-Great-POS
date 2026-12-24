import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(100, 'Name too long'),
});

export const updateCategorySchema = z.object({
  id: z.string().uuid('Invalid category ID'),
  name: z.string().trim().min(1, 'Category name is required').max(100, 'Name too long'),
});

export const toggleCategoryStatusSchema = z.object({
  id: z.string().uuid('Invalid category ID'),
  isActive: z.boolean(),
});

export const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(255, 'Name too long'),
  sku: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  barcode: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  category_id: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  price_rupees: z.coerce.number().min(0, 'Price must be greater than or equal to 0'),
  cost_rupees: z.coerce.number().min(0, 'Cost must be greater than or equal to 0').default(0),
  reorder_level: z.coerce.number().int('Reorder level must be a whole number').min(0).max(1_000_000),
});

export const updateProductSchema = z.object({
  id: z.string().uuid('Invalid product ID'),
  name: z.string().trim().min(1, 'Product name is required').max(255, 'Name too long'),
  sku: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  barcode: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  category_id: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  price_rupees: z.coerce.number().min(0, 'Price must be greater than or equal to 0'),
  cost_rupees: z.coerce.number().min(0, 'Cost must be greater than or equal to 0').default(0),
  reorder_level: z.coerce.number().int('Reorder level must be a whole number').min(0).max(1_000_000),
});

export const toggleProductStatusSchema = z.object({
  id: z.string().uuid('Invalid product ID'),
  isActive: z.boolean(),
});

export const adjustStockSchema = z.object({
  product_id: z.string().uuid('Invalid product ID'),
  change_qty: z.coerce
    .number()
    .int('Quantity must be an integer')
    .refine((val) => val !== 0, 'That matches the current stock, so there is nothing to change'),
  reason: z.string().trim().min(1, 'Reason is required').max(255, 'Reason too long'),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
