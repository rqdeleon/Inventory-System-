'use client'

import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/inventory/data-table'
import { itemColumns, type ItemRow } from './columns'

interface ItemTableProps {
  data: ItemRow[]
}

export function ItemTable({ data }: ItemTableProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Items</h1>
          <p className="text-sm text-muted-foreground">Your product catalog</p>
        </div>
        <Button asChild>
          <Link href="/items/new">
            <Plus className="mr-2 h-4 w-4" />
            New Item
          </Link>
        </Button>
      </div>

      <DataTable
        columns={itemColumns}
        data={data}
        searchPlaceholder="Search items by name or SKU…"
      />
    </div>
  )
}
