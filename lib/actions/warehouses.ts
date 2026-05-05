'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'

const WarehouseSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  address: z.string().max(500).optional(),
  is_default: z.boolean().default(false),
  is_active: z.boolean().default(true),
})

type Result = { success: true } | { error: string }

export async function createWarehouse(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = WarehouseSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()

  if (parsed.data.is_default) {
    await supabase.from('warehouses').update({ is_default: false }).eq('is_default', true)
  }

  const { error } = await supabase.from('warehouses').insert({
    ...parsed.data,
    address: parsed.data.address || null,
  })
  if (error) return { error: error.message }

  revalidatePath('/warehouses')
  return { success: true }
}

export async function updateWarehouse(id: string, data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = WarehouseSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()

  if (parsed.data.is_default) {
    await supabase.from('warehouses').update({ is_default: false }).neq('id', id).eq('is_default', true)
  }

  const { error } = await supabase.from('warehouses').update({
    ...parsed.data,
    address: parsed.data.address || null,
  }).eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/warehouses')
  return { success: true }
}
