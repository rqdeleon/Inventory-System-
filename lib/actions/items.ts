'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'

const ItemSchema = z.object({
  sku: z.string().min(1, 'SKU is required').max(100),
  name: z.string().min(1, 'Name is required').max(200),
  description: z.string().max(1000).optional(),
  category_id: z.string().min(1).nullable().optional(),
  unit_id: z.string().min(1).nullable().optional(),
  cost_price: z.coerce.number().min(0, 'Cost price must be non-negative'),
  selling_price: z.coerce.number().min(0, 'Selling price must be non-negative'),
  reorder_point: z.coerce.number().min(0, 'Reorder point must be non-negative'),
  is_active: z.boolean().default(true),
  image_url: z.string().max(500).optional(),
})

type Result = { success: true } | { error: string }

export async function createItem(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = ItemSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const { error } = await supabase.from('items').insert({
    ...parsed.data,
    category_id: parsed.data.category_id || null,
    unit_id: parsed.data.unit_id || null,
    description: parsed.data.description || null,
    image_url: parsed.data.image_url || null,
  })
  if (error) return { error: error.message }

  revalidatePath('/items')
  return { success: true }
}

export async function updateItem(id: string, data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = ItemSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const { error } = await supabase.from('items').update({
    ...parsed.data,
    category_id: parsed.data.category_id || null,
    unit_id: parsed.data.unit_id || null,
    description: parsed.data.description || null,
    image_url: parsed.data.image_url || null,
  }).eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/items')
  revalidatePath(`/items/${id}`)
  return { success: true }
}

export async function deleteItem(id: string): Promise<Result> {
  try {
    await requireRole(['admin'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('items').update({ is_active: false }).eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/items')
  return { success: true }
}
