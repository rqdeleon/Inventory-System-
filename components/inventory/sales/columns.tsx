'use client'

import { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Eye, CheckCircle, XCircle } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ConfirmDeleteDialog } from '@/components/inventory/confirm-delete-dialog'
import { confirmSalesOrder, cancelSalesOrder } from '@/lib/actions/sales-orders'

export type OrderStatus = 'draft' | 'confirmed' | 'processing' | 'completed' | 'cancelled'

export type SORow = {
  id: string
  so_number: string
  customer_name: string | null
  warehouse_name: string | null
  status: OrderStatus
  order_date: string
  expected_date: string | null
  total_amount: number
}

export const STATUS_BADGE: Record<OrderStatus, string> = {
  draft: 'bg-muted text-muted-foreground border-border',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  draft: 'Draft',
  confirmed: 'Confirmed',
  processing: 'Processing',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

function ActionsCell({ row }: { row: SORow }) {
  const [cancelOpen, setCancelOpen] = useState(false)
  const router = useRouter()

  async function handleConfirm() {
    const result = await confirmSalesOrder(row.id)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Sales order confirmed.')
      router.refresh()
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm">
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Actions</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/sales/${row.id}`}>
              <Eye className="mr-2 h-4 w-4" />
              View
            </Link>
          </DropdownMenuItem>
          {row.status === 'draft' && (
            <DropdownMenuItem onClick={handleConfirm}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Confirm
            </DropdownMenuItem>
          )}
          {(row.status === 'draft' || row.status === 'confirmed') && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setCancelOpen(true)}
              >
                <XCircle className="mr-2 h-4 w-4" />
                Cancel
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDeleteDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel sales order"
        description={`Cancel "${row.so_number}"? This cannot be undone.`}
        onConfirm={() => cancelSalesOrder(row.id)}
      />
    </>
  )
}

export const soColumns: ColumnDef<SORow>[] = [
  {
    accessorKey: 'so_number',
    header: 'SO Number',
    cell: ({ row }) => (
      <Link
        href={`/sales/${row.original.id}`}
        className="font-mono font-medium hover:underline underline-offset-2"
      >
        {row.original.so_number}
      </Link>
    ),
  },
  {
    accessorKey: 'customer_name',
    header: 'Customer',
    cell: ({ row }) => <span className="text-sm">{row.original.customer_name ?? '—'}</span>,
  },
  {
    accessorKey: 'warehouse_name',
    header: 'Warehouse',
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">{row.original.warehouse_name ?? '—'}</span>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={`text-xs capitalize ${STATUS_BADGE[row.original.status]}`}
      >
        {STATUS_LABEL[row.original.status]}
      </Badge>
    ),
  },
  {
    accessorKey: 'order_date',
    header: 'Order Date',
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {new Date(row.original.order_date + 'T00:00:00').toLocaleDateString()}
      </span>
    ),
  },
  {
    accessorKey: 'expected_date',
    header: 'Expected',
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {row.original.expected_date
          ? new Date(row.original.expected_date + 'T00:00:00').toLocaleDateString()
          : '—'}
      </span>
    ),
  },
  {
    accessorKey: 'total_amount',
    header: 'Total',
    cell: ({ row }) => (
      <span className="tabular-nums font-medium">
        {Number(row.original.total_amount).toLocaleString(undefined, {
          minimumFractionDigits: 2,
        })}
      </span>
    ),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => <ActionsCell row={row.original} />,
  },
]
