'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  createProductSchema,
  updateProductSchema,
  toggleProductStatusSchema,
  createCategorySchema,
  updateCategorySchema,
  toggleCategoryStatusSchema,
  adjustStockSchema,
} from '@/lib/validations/catalog';
import { rupeesToPaisa } from '@/lib/money';

async function verifyAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Unauthorized');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'admin' || !profile.is_active) {
    throw new Error('Forbidden: Admin access required');
  }

  return { supabase, user };
}

export async function createProduct(formData: FormData) {
  const { supabase } = await verifyAdmin();

  const rawData = {
    name: formData.get('name'),
    sku: formData.get('sku') || null,
    barcode: formData.get('barcode') || null,
    category_id: formData.get('category_id') || null,
    price_rupees: formData.get('price_rupees'),
    cost_rupees: formData.get('cost_rupees') || 0,
  };

  const parsed = createProductSchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Validation failed' };
  }

  const price_paisa = rupeesToPaisa(parsed.data.price_rupees);
  const cost_paisa = rupeesToPaisa(parsed.data.cost_rupees);

  const { error } = await supabase.from('products').insert({
    name: parsed.data.name,
    sku: parsed.data.sku,
    barcode: parsed.data.barcode,
    category_id: parsed.data.category_id,
    price_paisa,
    cost_paisa,
    is_active: true,
  });

  if (error) {
    if (error.code === '23505') {
      if (error.message.includes('sku')) return { error: 'A product with this SKU already exists.' };
      if (error.message.includes('barcode')) return { error: 'A product with this barcode already exists.' };
    }
    return { error: error.message };
  }

  revalidatePath('/admin/products');
  return { success: true };
}

export async function updateProduct(formData: FormData) {
  const { supabase } = await verifyAdmin();

  const rawData = {
    id: formData.get('id'),
    name: formData.get('name'),
    sku: formData.get('sku') || null,
    barcode: formData.get('barcode') || null,
    category_id: formData.get('category_id') || null,
    price_rupees: formData.get('price_rupees'),
    cost_rupees: formData.get('cost_rupees') || 0,
  };

  const parsed = updateProductSchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Validation failed' };
  }

  const price_paisa = rupeesToPaisa(parsed.data.price_rupees);
  const cost_paisa = rupeesToPaisa(parsed.data.cost_rupees);

  // Note: stock_qty is NEVER updated here directly per rules
  const { error } = await supabase
    .from('products')
    .update({
      name: parsed.data.name,
      sku: parsed.data.sku,
      barcode: parsed.data.barcode,
      category_id: parsed.data.category_id,
      price_paisa,
      cost_paisa,
      updated_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.id);

  if (error) {
    if (error.code === '23505') {
      if (error.message.includes('sku')) return { error: 'A product with this SKU already exists.' };
      if (error.message.includes('barcode')) return { error: 'A product with this barcode already exists.' };
    }
    return { error: error.message };
  }

  revalidatePath('/admin/products');
  return { success: true };
}

export async function toggleProductStatus(id: string, isActive: boolean) {
  const { supabase } = await verifyAdmin();

  const parsed = toggleProductStatusSchema.safeParse({ id, isActive });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid parameters' };
  }

  const { error } = await supabase
    .from('products')
    .update({
      is_active: parsed.data.isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/admin/products');
  return { success: true };
}

export async function createCategory(formData: FormData) {
  const { supabase } = await verifyAdmin();

  const rawData = {
    name: formData.get('name'),
  };

  const parsed = createCategorySchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Validation failed' };
  }

  const { error } = await supabase.from('categories').insert({
    name: parsed.data.name,
    is_active: true,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/admin/products');
  return { success: true };
}

export async function updateCategory(formData: FormData) {
  const { supabase } = await verifyAdmin();

  const rawData = {
    id: formData.get('id'),
    name: formData.get('name'),
  };

  const parsed = updateCategorySchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Validation failed' };
  }

  const { error } = await supabase
    .from('categories')
    .update({
      name: parsed.data.name,
      updated_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/admin/products');
  return { success: true };
}

export async function toggleCategoryStatus(id: string, isActive: boolean) {
  const { supabase } = await verifyAdmin();

  const parsed = toggleCategoryStatusSchema.safeParse({ id, isActive });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid parameters' };
  }

  const { error } = await supabase
    .from('categories')
    .update({
      is_active: parsed.data.isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/admin/products');
  return { success: true };
}

export async function adjustProductStock(formData: FormData) {
  const { supabase } = await verifyAdmin();

  const rawData = {
    product_id: formData.get('product_id'),
    change_qty: formData.get('change_qty'),
    reason: formData.get('reason'),
  };

  const parsed = adjustStockSchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Validation failed' };
  }

  const { data, error } = await supabase.rpc('adjust_stock', {
    product_id: parsed.data.product_id,
    change_qty: parsed.data.change_qty,
    reason: parsed.data.reason,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/admin/products');
  return { success: true, new_stock: data };
}
