'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/inventory/data-table'
import { unitColumns, type UnitRow } from './columns'
import { UnitFormDialog } from './unit-form-dialog'

interface UnitTableProps {
  data: UnitRow[]
}

export function UnitTable({ data }: UnitTableProps) {
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Units of Measure</h1>
          <p className="text-sm text-muted-foreground">Define how items are measured and sold</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Unit
        </Button>
      </div>

      <DataTable
        columns={unitColumns}
        data={data}
        searchPlaceholder="Search units…"
      />

      <UnitFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
