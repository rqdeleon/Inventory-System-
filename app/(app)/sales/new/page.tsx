import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'
import { SOForm } from '@/components/inventory/sales/so-form'
import type { CustomerOption, WarehouseOption, ItemOption } from '@/components/inventory/sales/so-form'

export default async function NewSalesOrderPage() {
  await requireRole(['admin', 'manager', 'staff'])
  const supabase = await createClient()

  const [
    { data: rawCustomers },
    { data: rawWarehouses },
    { data: rawItems },
  ] = await Promise.all([
    supabase
      .from('contacts')
      .select('id, name, company_name')
      .in('type', ['customer', 'both'])
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('warehouses')
      .select('id, name')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('items')
      .select('id, name, sku, selling_price, unit:units(abbreviation)')
      .eq('is_active', true)
      .order('name'),
  ])

  type RawItem = {
    id: string
    name: string
    sku: string
    selling_price: number
    unit: { abbreviation: string } | { abbreviation: string }[] | null
  }

  const customers: CustomerOption[] = (rawCustomers ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    company_name: c.company_name,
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
      selling_price: Number(item.selling_price),
      unit_abbreviation: (unit as { abbreviation: string } | null)?.abbreviation ?? null,
    }
  })

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Sales Order</h1>
        <p className="text-sm text-muted-foreground">Create a sales order for a customer</p>
      </div>
      <SOForm customers={customers} warehouses={warehouses} items={items} />
    </div>
  )
}
