'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/inventory/data-table'
import { warehouseColumns, type WarehouseRow } from './columns'
import { WarehouseFormDialog } from './warehouse-form-dialog'

interface WarehouseTableProps {
  data: WarehouseRow[]
}

export function WarehouseTable({ data }: WarehouseTableProps) {
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Warehouses</h1>
          <p className="text-sm text-muted-foreground">Manage your storage locations</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Warehouse
        </Button>
      </div>

      <DataTable
        columns={warehouseColumns}
        data={data}
        searchPlaceholder="Search warehouses…"
      />

      <WarehouseFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
