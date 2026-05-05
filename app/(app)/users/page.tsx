import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'
import { UsersTable } from '@/components/inventory/users/users-table'
import type { UserRow } from '@/components/inventory/users/columns'

export default async function UsersPage() {
  const currentProfile = await requireRole(['admin'])
  const supabase = await createClient()

  const { data } = await supabase
    .from('profiles')
    .select('id, name, email, role, is_active, created_at')
    .order('created_at', { ascending: true })

  const users: UserRow[] = (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    email: p.email,
    role: p.role as UserRow['role'],
    is_active: p.is_active,
    created_at: p.created_at,
  }))

  return <UsersTable data={users} currentUserId={currentProfile.id} />
}
