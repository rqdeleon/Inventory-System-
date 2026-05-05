import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { WarehouseTable } from '@/components/inventory/warehouses/warehouse-table'

export default async function WarehousesPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data } = await supabase
    .from('warehouses')
    .select('id, name, address, is_active, is_default, created_at')
    .order('name')

  return <WarehouseTable data={data ?? []} />
}
