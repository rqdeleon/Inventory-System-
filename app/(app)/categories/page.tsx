import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { CategoryTable } from '@/components/inventory/categories/category-table'
import type { CategoryRow } from '@/components/inventory/categories/columns'

export default async function CategoriesPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data } = await supabase
    .from('categories')
    .select('id, name, description, parent_id, created_at, parent:categories!parent_id(name)')
    .order('name')

  const rows: CategoryRow[] = (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    parent_id: row.parent_id,
    parent_name: Array.isArray(row.parent)
      ? (row.parent[0]?.name ?? null)
      : ((row.parent as { name: string } | null)?.name ?? null),
    created_at: row.created_at,
  }))

  return <CategoryTable data={rows} />
}
