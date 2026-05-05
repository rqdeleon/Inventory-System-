import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { ItemTable } from '@/components/inventory/items/item-table'
import type { ItemRow } from '@/components/inventory/items/columns'

export default async function ItemsPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data } = await supabase
    .from('items')
    .select('id, sku, name, is_active, cost_price, selling_price, reorder_point, category:categories(name), unit:units(abbreviation), item_warehouse_stock(quantity_available)')
    .order('name')

  type RawItem = {
    id: string; 
    sku: string; 
    name: string; 
    is_active: boolean
    cost_price: number; 
    selling_price: number; 
    reorder_point: number
    category: { name: string } | { name: string }[] | null
    unit: { abbreviation: string } | { abbreviation: string }[] | null
    item_warehouse_stock: { quantity_available: number | null }[]
  }

  const rows: ItemRow[] = ((data ?? []) as unknown as RawItem[]).map((item) => {
    const totalAvailable = item.item_warehouse_stock.reduce((s, w) => s + (w.quantity_available ?? 0), 0)
    const category = Array.isArray(item.category) ? item.category[0] : item.category
    const unit = Array.isArray(item.unit) ? item.unit[0] : item.unit

    return {
      id: item.id,
      sku: item.sku,
      name: item.name,
      category_name: (category as { name: string } | null)?.name ?? null,
      unit_abbreviation: (unit as { abbreviation: string } | null)?.abbreviation ?? null,
      cost_price: Number(item.cost_price),
      selling_price: Number(item.selling_price),
      reorder_point: Number(item.reorder_point),
      quantity_available: totalAvailable,
      is_active: item.is_active,
    }
  })

  return <ItemTable data={rows} />
}
