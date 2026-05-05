import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { PurchaseTable } from '@/components/inventory/purchases/purchase-table'
import type { PORow, OrderStatus } from '@/components/inventory/purchases/columns'

export default async function PurchasesPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data } = await supabase
    .from('purchase_orders')
    .select('id, po_number, status, order_date, expected_date, total_amount, vendor:contacts(name), warehouse:warehouses(name)')
    .order('created_at', { ascending: false })

  type RawPO = {
    id: string
    po_number: string
    status: string
    order_date: string
    expected_date: string | null
    total_amount: number
    vendor: { name: string } | { name: string }[] | null
    warehouse: { name: string } | { name: string }[] | null
  }

  const rows: PORow[] = ((data ?? []) as unknown as RawPO[]).map((po) => ({
    id: po.id,
    po_number: po.po_number,
    status: po.status as OrderStatus,
    order_date: po.order_date,
    expected_date: po.expected_date,
    total_amount: Number(po.total_amount),
    vendor_name: Array.isArray(po.vendor)
      ? (po.vendor[0]?.name ?? null)
      : (po.vendor?.name ?? null),
    warehouse_name: Array.isArray(po.warehouse)
      ? (po.warehouse[0]?.name ?? null)
      : (po.warehouse?.name ?? null),
  }))

  return <PurchaseTable data={rows} />
}
