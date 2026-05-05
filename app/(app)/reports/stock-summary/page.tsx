import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { StockSummaryView, type StockSummaryRow } from '@/components/inventory/reports/stock-summary-view'

export default async function StockSummaryPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data: rawStock } = await supabase
    .from('item_warehouse_stock')
    .select(
      'quantity_on_hand, quantity_reserved, quantity_available, item:items(id, name, sku, reorder_point, category:categories(name), unit:units(abbreviation)), warehouse:warehouses(name)'
    )
    .order('item_id')

  type RawStock = {
    quantity_on_hand: number
    quantity_reserved: number
    quantity_available: number
    item:
      | {
          id: string
          name: string
          sku: string
          reorder_point: number
          category: { name: string } | { name: string }[] | null
          unit: { abbreviation: string } | { abbreviation: string }[] | null
        }
      | null
    warehouse: { name: string } | { name: string }[] | null
  }

  const rows: StockSummaryRow[] = ((rawStock ?? []) as unknown as RawStock[])
    .filter((s) => s.item !== null)
    .map((s) => {
      const item = s.item!
      const warehouse = Array.isArray(s.warehouse) ? s.warehouse[0] : s.warehouse
      const category = Array.isArray(item.category) ? item.category[0] : item.category
      const unit = Array.isArray(item.unit) ? item.unit[0] : item.unit
      const available = Number(s.quantity_available ?? 0)
      const reorderPt = Number(item.reorder_point ?? 0)
      return {
        item_id: item.id,
        item_name: item.name,
        sku: item.sku,
        category_name: (category as { name: string } | null)?.name ?? null,
        unit_abbreviation: (unit as { abbreviation: string } | null)?.abbreviation ?? null,
        warehouse_name: (warehouse as { name: string } | null)?.name ?? '—',
        quantity_on_hand: Number(s.quantity_on_hand),
        quantity_reserved: Number(s.quantity_reserved),
        quantity_available: available,
        reorder_point: reorderPt,
        is_low_stock: reorderPt > 0 && available <= reorderPt,
      }
    })

  return <StockSummaryView data={rows} />
}
