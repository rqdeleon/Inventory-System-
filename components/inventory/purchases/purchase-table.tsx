'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/inventory/data-table'
import { poColumns, type PORow, type OrderStatus, STATUS_LABEL } from './columns'

interface PurchaseTableProps {
  data: PORow[]
}

const STATUS_TABS: Array<{ key: OrderStatus | 'all'; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'draft', label: STATUS_LABEL.draft },
  { key: 'confirmed', label: STATUS_LABEL.confirmed },
  { key: 'completed', label: STATUS_LABEL.completed },
  { key: 'cancelled', label: STATUS_LABEL.cancelled },
]

export function PurchaseTable({ data }: PurchaseTableProps) {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all')

  const filtered = statusFilter === 'all' ? data : data.filter((po) => po.status === statusFilter)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Purchase Orders</h1>
          <p className="text-sm text-muted-foreground">Manage vendor orders and stock receipts</p>
        </div>
        <Button asChild>
          <Link href="/purchases/new">
            <Plus className="mr-2 h-4 w-4" />
            New PO
          </Link>
        </Button>
      </div>

      <div className="flex gap-1 border-b border-border">
        {STATUS_TABS.map(({ key, label }) => {
          const isActive = key === statusFilter
          const count = key === 'all' ? data.length : data.filter((po) => po.status === key).length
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
        columns={poColumns}
        data={filtered}
        searchPlaceholder="Search by PO number or vendor…"
      />
    </div>
  )
}
