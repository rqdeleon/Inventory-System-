import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'
import { POForm } from '@/components/inventory/purchases/po-form'
import type { VendorOption, WarehouseOption, ItemOption } from '@/components/inventory/purchases/po-form'

export default async function NewPurchaseOrderPage() {
  await requireRole(['admin', 'manager', 'staff'])
  const supabase = await createClient()

  const [
    { data: rawVendors },
    { data: rawWarehouses },
    { data: rawItems },
  ] = await Promise.all([
    supabase
      .from('contacts')
      .select('id, name, company_name')
      .in('type', ['vendor', 'both'])
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('warehouses')
      .select('id, name')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('items')
      .select('id, name, sku, cost_price, unit:units(abbreviation)')
      .eq('is_active', true)
      .order('name'),
  ])

  type RawItem = {
    id: string
    name: string
    sku: string
    cost_price: number
    unit: { abbreviation: string } | { abbreviation: string }[] | null
  }

  const vendors: VendorOption[] = (rawVendors ?? []).map((v) => ({
    id: v.id,
    name: v.name,
    company_name: v.company_name,
  }))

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
      cost_price: Number(item.cost_price),
      unit_abbreviation: (unit as { abbreviation: string } | null)?.abbreviation ?? null,
    }
  })

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Purchase Order</h1>
        <p className="text-sm text-muted-foreground">Create a purchase order for a vendor</p>
      </div>
      <POForm vendors={vendors} warehouses={warehouses} items={items} />
    </div>
  )
}
