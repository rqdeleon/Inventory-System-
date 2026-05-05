import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'
import { BillForm } from '@/components/inventory/bills/bill-form'
import type { VendorOption, ItemOption } from '@/components/inventory/bills/bill-form'

export default async function NewBillPage() {
  await requireRole(['admin', 'manager', 'staff'])
  const supabase = await createClient()

  const [{ data: rawVendors }, { data: rawItems }] = await Promise.all([
    supabase
      .from('contacts')
      .select('id, name, company_name')
      .in('type', ['vendor', 'both'])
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
        <h1 className="text-2xl font-bold tracking-tight">New Bill</h1>
        <p className="text-sm text-muted-foreground">Record a vendor bill for payment</p>
      </div>
      <BillForm vendors={vendors} items={items} />
    </div>
  )
}
