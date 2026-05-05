import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { LowStockView, type LowStockReportRow } from '@/components/inventory/reports/low-stock-view'

export default async function LowStockPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data: rawItems } = await supabase
    .from('items')
    .select(
      'id, name, sku, reorder_point, category:categories(name), unit:units(abbreviation), item_warehouse_stock(quantity_available)'
    )
    .eq('is_active', true)
    .gt('reorder_point', 0)

  type RawItem = {
    id: string
    name: string
    sku: string
    reorder_point: number
    category: { name: string } | { name: string }[] | null
    unit: { abbreviation: string } | { abbreviation: string }[] | null
    item_warehouse_stock: { quantity_available: number | null }[]
  }

  const rows: LowStockReportRow[] = ((rawItems ?? []) as unknown as RawItem[])
    .map((item) => {
      const category = Array.isArray(item.category) ? item.category[0] : item.category
      const unit = Array.isArray(item.unit) ? item.unit[0] : item.unit
      const totalAvailable = (item.item_warehouse_stock ?? []).reduce(
        (sum, s) => sum + Number(s.quantity_available ?? 0),
        0
      )
      const reorderPt = Number(item.reorder_point)
      return {
        item_id: item.id,
        item_name: item.name,
        sku: item.sku,
        category_name: (category as { name: string } | null)?.name ?? null,
        unit_abbreviation: (unit as { abbreviation: string } | null)?.abbreviation ?? null,
        total_available: totalAvailable,
        reorder_point: reorderPt,
        shortage: Math.max(0, reorderPt - totalAvailable),
      }
    })
    .filter((r) => r.total_available <= r.reorder_point)
    .sort((a, b) => b.shortage - a.shortage)

  return <LowStockView data={rows} />
}
