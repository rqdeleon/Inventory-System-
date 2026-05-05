import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'
import { ItemForm } from '@/components/inventory/items/item-form'

export default async function NewItemPage() {
  await requireRole(['admin', 'manager'])
  const supabase = await createClient()

  const [{ data: categories }, { data: units }] = await Promise.all([
    supabase.from('categories').select('id, name').order('name'),
    supabase.from('units').select('id, name, abbreviation').order('name'),
  ])

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Item</h1>
        <p className="text-sm text-muted-foreground">Add a new product to your catalog</p>
      </div>
      <ItemForm categories={categories ?? []} units={units ?? []} />
    </div>
  )
}
