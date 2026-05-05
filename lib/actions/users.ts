'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireRole } from '@/lib/auth/session'
import type { AppRole } from '@/types'

type Result = { success: true } | { error: string }

const RoleSchema = z.enum(['admin', 'manager', 'staff', 'viewer'])

export async function updateUserRole(userId: string, role: AppRole): Promise<Result> {
  try {
    await requireRole(['admin'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = RoleSchema.safeParse(role)
  if (!parsed.success) return { error: 'Invalid role.' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('profiles')
    .update({ role: parsed.data })
    .eq('id', userId)

  if (error) return { error: error.message }
  revalidatePath('/users')
  return { success: true }
}

export async function toggleUserActive(userId: string, isActive: boolean): Promise<Result> {
  try {
    await requireRole(['admin'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('profiles')
    .update({ is_active: isActive })
    .eq('id', userId)

  if (error) return { error: error.message }
  revalidatePath('/users')
  return { success: true }
}

const InviteSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1).max(200).optional(),
})

export async function inviteUser(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = InviteSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const adminClient = createAdminClient()
  const { error } = await adminClient.auth.admin.inviteUserByEmail(parsed.data.email, {
    data: { full_name: parsed.data.name ?? '' },
  })

  if (error) return { error: error.message }
  return { success: true }
}
