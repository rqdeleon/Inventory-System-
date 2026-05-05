import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'
import { InvoiceForm } from '@/components/inventory/invoices/invoice-form'
import type { CustomerOption, ItemOption } from '@/components/inventory/invoices/invoice-form'

export default async function NewInvoicePage() {
  await requireRole(['admin', 'manager', 'staff'])
  const supabase = await createClient()

  const [{ data: rawCustomers }, { data: rawItems }] = await Promise.all([
    supabase
      .from('contacts')
      .select('id, name, company_name')
      .in('type', ['customer', 'both'])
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
        <h1 className="text-2xl font-bold tracking-tight">New Invoice</h1>
        <p className="text-sm text-muted-foreground">Create an invoice for a customer</p>
      </div>
      <InvoiceForm customers={customers} items={items} />
    </div>
  )
}
