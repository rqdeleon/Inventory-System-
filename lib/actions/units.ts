'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'

const UnitSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  abbreviation: z.string().min(1, 'Abbreviation is required').max(20),
})

type Result = { success: true } | { error: string }

export async function createUnit(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = UnitSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const { error } = await supabase.from('units').insert(parsed.data)
  if (error) return { error: error.message }

  revalidatePath('/units')
  return { success: true }
}

export async function updateUnit(id: string, data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = UnitSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const { error } = await supabase.from('units').update(parsed.data).eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/units')
  return { success: true }
}

export async function deleteUnit(id: string): Promise<Result> {
  try {
    await requireRole(['admin'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('units').delete().eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/units')
  return { success: true }
}
