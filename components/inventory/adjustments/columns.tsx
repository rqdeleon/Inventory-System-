'use client'

import { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export type AdjustmentRow = {
  id: string
  adj_number: string
  reason: AdjustmentReason
  warehouse_name: string | null
  adjusted_at: string
  line_count: number
}

export type AdjustmentReason =
  | 'damaged'
  | 'expired'
  | 'returned'
  | 'opening_stock'
  | 'stocktake_correction'
  | 'other'

export const REASON_LABEL: Record<AdjustmentReason, string> = {
  damaged: 'Damaged',
  expired: 'Expired',
  returned: 'Returned',
  opening_stock: 'Opening Stock',
  stocktake_correction: 'Stocktake Correction',
  other: 'Other',
}

export const REASON_BADGE: Record<AdjustmentReason, string> = {
  damaged: 'border-destructive/40 text-destructive bg-destructive/10',
  expired: 'border-orange-400/40 text-orange-600 bg-orange-50 dark:bg-orange-950/30',
  returned: 'border-blue-400/40 text-blue-600 bg-blue-50 dark:bg-blue-950/30',
  opening_stock: 'border-green-400/40 text-green-600 bg-green-50 dark:bg-green-950/30',
  stocktake_correction: 'border-violet-400/40 text-violet-600 bg-violet-50 dark:bg-violet-950/30',
  other: 'border-border text-muted-foreground',
}

function ActionsCell({ row }: { row: { original: AdjustmentRow } }) {
  const router = useRouter()
  const { id } = row.original
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => router.push(`/adjustments/${id}`)}>
          View
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export const columns: ColumnDef<AdjustmentRow>[] = [
  {
    accessorKey: 'adj_number',
    header: 'Number',
    cell: ({ row }) => (
      <span className="font-mono text-sm font-medium">{row.original.adj_number}</span>
    ),
  },
  {
    accessorKey: 'reason',
    header: 'Reason',
    cell: ({ row }) => {
      const reason = row.original.reason
      return (
        <span
          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${REASON_BADGE[reason]}`}
        >
          {REASON_LABEL[reason]}
        </span>
      )
    },
  },
  {
    accessorKey: 'warehouse_name',
    header: 'Warehouse',
    cell: ({ row }) => row.original.warehouse_name ?? '—',
  },
  {
    accessorKey: 'line_count',
    header: 'Items',
    cell: ({ row }) => (
      <span className="tabular-nums">{row.original.line_count}</span>
    ),
  },
  {
    accessorKey: 'adjusted_at',
    header: 'Date',
    cell: ({ row }) =>
      new Date(row.original.adjusted_at).toLocaleDateString(),
  },
  {
    id: 'actions',
    cell: ActionsCell,
  },
]
