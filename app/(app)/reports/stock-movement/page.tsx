import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { StockMovementView, type MovementRow } from '@/components/inventory/reports/stock-movement-view'

export default async function StockMovementPage() {
  await requireAuth()
  const supabase = await createClient()

  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  const { data: rawTxns } = await supabase
    .from('item_transactions')
    .select(
      'id, transaction_type, reference_number, quantity_change, quantity_after, created_at, item:items(id, name, sku), warehouse:warehouses(name)'
    )
    .gte('created_at', thirtyDaysAgo.toISOString())
    .order('created_at', { ascending: false })
    .limit(500)

  type RawTxn = {
    id: string
    transaction_type: string
    reference_number: string | null
    quantity_change: number
    quantity_after: number
    created_at: string
    item: { id: string; name: string; sku: string } | { id: string; name: string; sku: string }[] | null
    warehouse: { name: string } | { name: string }[] | null
  }

  const rows: MovementRow[] = ((rawTxns ?? []) as unknown as RawTxn[])
    .filter((t) => t.item !== null)
    .map((t) => {
      const item = Array.isArray(t.item) ? t.item[0] : t.item
      const warehouse = Array.isArray(t.warehouse) ? t.warehouse[0] : t.warehouse
      return {
        id: t.id,
        item_name: (item as { name: string } | null)?.name ?? '—',
        sku: (item as { sku: string } | null)?.sku ?? '—',
        warehouse_name: (warehouse as { name: string } | null)?.name ?? '—',
        transaction_type: t.transaction_type,
        reference_number: t.reference_number,
        quantity_change: Number(t.quantity_change),
        quantity_after: Number(t.quantity_after),
        created_at: t.created_at,
      }
    })

  return <StockMovementView data={rows} />
}
