import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { ContactTable } from '@/components/inventory/contacts/contact-table'
import type { ContactRow } from '@/components/inventory/contacts/columns'

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>
}) {
  await requireAuth()
  const { type } = await searchParams
  const supabase = await createClient()

  const query = supabase
    .from('contacts')
    .select('id, type, name, company_name, email, phone, address, notes, is_active')
    .order('name')

  if (type === 'customer') query.eq('type', 'customer')
  else if (type === 'vendor') query.eq('type', 'vendor')

  const { data } = await query

  const rows: ContactRow[] = (data ?? []).map((c) => ({
    id: c.id,
    type: c.type as ContactRow['type'],
    name: c.name,
    company_name: c.company_name,
    email: c.email,
    phone: c.phone,
    address: c.address,
    notes: c.notes,
    is_active: c.is_active,
  }))

  const validFilter = type === 'customer' || type === 'vendor' ? type : null

  return <ContactTable data={rows} activeFilter={validFilter} />
}
