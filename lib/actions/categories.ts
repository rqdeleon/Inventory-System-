'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'

const CategorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().max(500).optional(),
  parent_id: z.string().min(1).nullable().optional(),
})

type Result = { success: true } | { error: string }

export async function createCategory(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = CategorySchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const { error } = await supabase.from('categories').insert({
    ...parsed.data,
    parent_id: parsed.data.parent_id || null,
  })
  if (error) return { error: error.message }

  revalidatePath('/categories')
  return { success: true }
}

export async function updateCategory(id: string, data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = CategorySchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const { error } = await supabase.from('categories').update({
    ...parsed.data,
    parent_id: parsed.data.parent_id || null,
  }).eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/categories')
  return { success: true }
}

export async function deleteCategory(id: string): Promise<Result> {
  try {
    await requireRole(['admin'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/categories')
  return { success: true }
}
