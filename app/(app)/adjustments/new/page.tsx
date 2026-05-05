import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'
import { AdjustmentForm } from '@/components/inventory/adjustments/adjustment-form'
import type { WarehouseOption, ItemOption } from '@/components/inventory/adjustments/adjustment-form'

export default async function NewAdjustmentPage() {
  await requireRole(['admin', 'manager', 'staff'])
  const supabase = await createClient()

  const [{ data: rawWarehouses }, { data: rawItems }] = await Promise.all([
    supabase
      .from('warehouses')
      .select('id, name')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('items')
      .select('id, name, sku, unit:units(abbreviation)')
      .eq('is_active', true)
      .order('name'),
  ])

  type RawItem = {
    id: string
    name: string
    sku: string
    unit: { abbreviation: string } | { abbreviation: string }[] | null
  }

  const warehouses: WarehouseOption[] = (rawWarehouses ?? []).map((w) => ({
    id: w.id,
    name: w.name,
  }))

  const items: ItemOption[] = ((rawItems ?? []) as unknown as RawItem[]).map((item) => {
    const unit = Array.isArray(item.unit) ? item.unit[0] : item.unit
    return {
      id: item.id,
      name: item.name,
      sku: item.sku,
      unit_abbreviation: (unit as { abbreviation: string } | null)?.abbreviation ?? null,
    }
  })

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Stock Adjustment</h1>
        <p className="text-sm text-muted-foreground">
          Manually correct stock levels — changes apply immediately
        </p>
      </div>
      <AdjustmentForm warehouses={warehouses} items={items} />
    </div>
  )
}
