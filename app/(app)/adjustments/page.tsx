import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { AdjustmentsTable } from '@/components/inventory/adjustments/adjustments-table'
import type { AdjustmentRow, AdjustmentReason } from '@/components/inventory/adjustments/columns'

export default async function AdjustmentsPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data } = await supabase
    .from('stock_adjustments')
    .select('id, adj_number, reason, adjusted_at, warehouse:warehouses(name), stock_adjustment_lines(id)')
    .order('adjusted_at', { ascending: false })

  type RawAdj = {
    id: string
    adj_number: string
    reason: string
    adjusted_at: string
    warehouse: { name: string } | { name: string }[] | null
    stock_adjustment_lines: { id: string }[]
  }

  const rows: AdjustmentRow[] = ((data ?? []) as unknown as RawAdj[]).map((adj) => ({
    id: adj.id,
    adj_number: adj.adj_number,
    reason: adj.reason as AdjustmentReason,
    warehouse_name: Array.isArray(adj.warehouse)
      ? (adj.warehouse[0]?.name ?? null)
      : (adj.warehouse?.name ?? null),
    adjusted_at: adj.adjusted_at,
    line_count: adj.stock_adjustment_lines.length,
  }))

  return <AdjustmentsTable data={rows} />
}
