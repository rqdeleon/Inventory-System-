import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'
import { ItemForm } from '@/components/inventory/items/item-form'

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(['admin', 'manager'])
  const { id } = await params
  const supabase = await createClient()

  const [{ data: item }, { data: categories }, { data: units }] = await Promise.all([
    supabase
      .from('items')
      .select('id, sku, name, description, category_id, unit_id, cost_price, selling_price, reorder_point, is_active, image_url')
      .eq('id', id)
      .single(),
    supabase.from('categories').select('id, name').order('name'),
    supabase.from('units').select('id, name, abbreviation').order('name'),
  ])

  if (!item) notFound()

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Edit Item</h1>
        <p className="text-sm text-muted-foreground font-mono">{item.sku}</p>
      </div>
      <ItemForm
        categories={categories ?? []}
        units={units ?? []}
        defaultValues={{
          id: item.id,
          sku: item.sku,
          name: item.name,
          description: item.description ?? '',
          category_id: item.category_id ?? '',
          unit_id: item.unit_id ?? '',
          cost_price: Number(item.cost_price),
          selling_price: Number(item.selling_price),
          reorder_point: Number(item.reorder_point),
          is_active: item.is_active,
          image_url: item.image_url ?? '',
        }}
      />
    </div>
  )
}
