import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { UnitTable } from '@/components/inventory/units/unit-table'

export default async function UnitsPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data } = await supabase
    .from('units')
    .select('id, name, abbreviation, created_at')
    .order('name')

  return <UnitTable data={data ?? []} />
}
