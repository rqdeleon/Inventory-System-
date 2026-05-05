'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/inventory/data-table'
import { billColumns, type BillRow, type BillStatus, STATUS_LABEL } from './columns'

interface BillsTableProps {
  data: BillRow[]
}

const STATUS_TABS: Array<{ key: BillStatus | 'all'; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'draft', label: STATUS_LABEL.draft },
  { key: 'confirmed', label: STATUS_LABEL.confirmed },
  { key: 'completed', label: STATUS_LABEL.completed },
  { key: 'cancelled', label: STATUS_LABEL.cancelled },
]

export function BillsTable({ data }: BillsTableProps) {
  const [statusFilter, setStatusFilter] = useState<BillStatus | 'all'>('all')

  const filtered =
    statusFilter === 'all' ? data : data.filter((bill) => bill.status === statusFilter)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bills</h1>
          <p className="text-sm text-muted-foreground">Manage vendor bills and payments</p>
        </div>
        <Button asChild>
          <Link href="/bills/new">
            <Plus className="mr-2 h-4 w-4" />
            New Bill
          </Link>
        </Button>
      </div>

      <div className="flex gap-1 border-b border-border">
        {STATUS_TABS.map(({ key, label }) => {
          const isActive = key === statusFilter
          const count =
            key === 'all' ? data.length : data.filter((bill) => bill.status === key).length
          return (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
                isActive
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {label}
              {count > 0 && (
                <span className="ml-1.5 text-xs text-muted-foreground">({count})</span>
              )}
            </button>
          )
        })}
      </div>

      <DataTable
        columns={billColumns}
        data={filtered}
        searchPlaceholder="Search by bill number or vendor…"
      />
    </div>
  )
}
