'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'

const ContactSchema = z.object({
  type: z.enum(['customer', 'vendor', 'both']),
  name: z.string().min(1, 'Name is required').max(200),
  company_name: z.string().max(200).optional(),
  email: z.string().email('Invalid email').max(200).optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  address: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
  is_active: z.boolean(),
})

type Result = { success: true } | { error: string }

export async function createContact(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = ContactSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const { error } = await supabase.from('contacts').insert({
    ...parsed.data,
    company_name: parsed.data.company_name || null,
    email: parsed.data.email || null,
    phone: parsed.data.phone || null,
    address: parsed.data.address || null,
    notes: parsed.data.notes || null,
  })
  if (error) return { error: error.message }

  revalidatePath('/contacts')
  return { success: true }
}

export async function updateContact(id: string, data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = ContactSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const { error } = await supabase.from('contacts').update({
    ...parsed.data,
    company_name: parsed.data.company_name || null,
    email: parsed.data.email || null,
    phone: parsed.data.phone || null,
    address: parsed.data.address || null,
    notes: parsed.data.notes || null,
  }).eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/contacts')
  return { success: true }
}

export async function deleteContact(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('contacts').delete().eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/contacts')
  return { success: true }
}
