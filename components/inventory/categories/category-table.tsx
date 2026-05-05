'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/inventory/data-table'
import { getCategoryColumns, type CategoryRow } from './columns'
import { CategoryFormDialog } from './category-form-dialog'

interface CategoryTableProps {
  data: CategoryRow[]
}

export function CategoryTable({ data }: CategoryTableProps) {
  const [createOpen, setCreateOpen] = useState(false)
  const columns = getCategoryColumns(data)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
          <p className="text-sm text-muted-foreground">Organise your products into categories</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Category
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={data}
        searchPlaceholder="Search categories…"
      />

      <CategoryFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        allCategories={data}
      />
    </div>
  )
}
