import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { SalesTable } from '@/components/inventory/sales/sales-table'
import type { SORow, OrderStatus } from '@/components/inventory/sales/columns'

export default async function SalesOrdersPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data } = await supabase
    .from('sales_orders')
    .select('id, so_number, status, order_date, expected_date, total_amount, customer:contacts(name), warehouse:warehouses(name)')
    .order('created_at', { ascending: false })

  type RawSO = {
    id: string
    so_number: string
    status: string
    order_date: string
    expected_date: string | null
    total_amount: number
    customer: { name: string } | { name: string }[] | null
    warehouse: { name: string } | { name: string }[] | null
  }

  const rows: SORow[] = ((data ?? []) as unknown as RawSO[]).map((so) => ({
    id: so.id,
    so_number: so.so_number,
    status: so.status as OrderStatus,
    order_date: so.order_date,
    expected_date: so.expected_date,
    total_amount: Number(so.total_amount),
    customer_name: Array.isArray(so.customer)
      ? (so.customer[0]?.name ?? null)
      : (so.customer?.name ?? null),
    warehouse_name: Array.isArray(so.warehouse)
      ? (so.warehouse[0]?.name ?? null)
      : (so.warehouse?.name ?? null),
  }))

  return <SalesTable data={rows} />
}
