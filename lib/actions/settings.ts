'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'

const SettingsSchema = z.object({
  company_name: z.string().min(1, 'Company name is required').max(200),
  company_email: z.string().email('Invalid email').max(200).optional().or(z.literal('')),
  company_address: z.string().max(500).optional(),
  company_phone: z.string().max(50).optional(),
  currency: z.string().min(1, 'Currency is required').max(10),
  timezone: z.string().min(1, 'Timezone is required').max(100),
})

type Result = { success: true } | { error: string }

export async function updateSettings(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = SettingsSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()

  const { data: existing, error: fetchError } = await supabase
    .from('settings')
    .select('id')
    .limit(1)
    .single()

  if (fetchError || !existing) return { error: 'Settings record not found.' }

  const { error } = await supabase
    .from('settings')
    .update({
      company_name: parsed.data.company_name,
      company_email: parsed.data.company_email || null,
      company_address: parsed.data.company_address || null,
      company_phone: parsed.data.company_phone || null,
      currency: parsed.data.currency,
      timezone: parsed.data.timezone,
    })
    .eq('id', existing.id)

  if (error) return { error: error.message }
  revalidatePath('/settings')
  return { success: true }
}
