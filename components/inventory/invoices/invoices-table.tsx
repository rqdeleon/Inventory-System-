'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/inventory/data-table'
import { invoiceColumns, type InvoiceRow, type InvoiceStatus, STATUS_LABEL } from './columns'

interface InvoicesTableProps {
  data: InvoiceRow[]
}

const STATUS_TABS: Array<{ key: InvoiceStatus | 'all'; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'draft', label: STATUS_LABEL.draft },
  { key: 'confirmed', label: STATUS_LABEL.confirmed },
  { key: 'completed', label: STATUS_LABEL.completed },
  { key: 'cancelled', label: STATUS_LABEL.cancelled },
]

export function InvoicesTable({ data }: InvoicesTableProps) {
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'all'>('all')

  const filtered =
    statusFilter === 'all' ? data : data.filter((inv) => inv.status === statusFilter)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invoices</h1>
          <p className="text-sm text-muted-foreground">Manage customer invoices and payments</p>
        </div>
        <Button asChild>
          <Link href="/invoices/new">
            <Plus className="mr-2 h-4 w-4" />
            New Invoice
          </Link>
        </Button>
      </div>

      <div className="flex gap-1 border-b border-border">
        {STATUS_TABS.map(({ key, label }) => {
          const isActive = key === statusFilter
          const count =
            key === 'all' ? data.length : data.filter((inv) => inv.status === key).length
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
        columns={invoiceColumns}
        data={filtered}
        searchPlaceholder="Search by invoice number or customer…"
      />
    </div>
  )
}
