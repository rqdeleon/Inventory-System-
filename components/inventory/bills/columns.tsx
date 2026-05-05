'use client'

import { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Eye, CheckCircle, XCircle, DollarSign } from 'lucide-react'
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
import { confirmBill, cancelBill, markBillPaid } from '@/lib/actions/bills'

export type BillStatus = 'draft' | 'confirmed' | 'processing' | 'completed' | 'cancelled'

export type BillRow = {
  id: string
  bill_number: string
  vendor_name: string | null
  status: BillStatus
  bill_date: string
  due_date: string | null
  total_amount: number
  amount_paid: number
}

export const STATUS_BADGE: Record<BillStatus, string> = {
  draft: 'bg-muted text-muted-foreground border-border',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
}

export const STATUS_LABEL: Record<BillStatus, string> = {
  draft: 'Draft',
  confirmed: 'Received',
  processing: 'Processing',
  completed: 'Paid',
  cancelled: 'Cancelled',
}

function ActionsCell({ row }: { row: BillRow }) {
  const [cancelOpen, setCancelOpen] = useState(false)
  const router = useRouter()

  async function handleConfirm() {
    const result = await confirmBill(row.id)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Bill marked as received.')
      router.refresh()
    }
  }

  async function handleMarkPaid() {
    const result = await markBillPaid(row.id)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Bill marked as paid.')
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
            <Link href={`/bills/${row.id}`}>
              <Eye className="mr-2 h-4 w-4" />
              View
            </Link>
          </DropdownMenuItem>
          {row.status === 'draft' && (
            <DropdownMenuItem onClick={handleConfirm}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Mark Received
            </DropdownMenuItem>
          )}
          {row.status === 'confirmed' && (
            <DropdownMenuItem onClick={handleMarkPaid}>
              <DollarSign className="mr-2 h-4 w-4" />
              Mark Paid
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
        title="Cancel bill"
        description={`Cancel "${row.bill_number}"? This cannot be undone.`}
        onConfirm={() => cancelBill(row.id)}
      />
    </>
  )
}

export const billColumns: ColumnDef<BillRow>[] = [
  {
    accessorKey: 'bill_number',
    header: 'Bill #',
    cell: ({ row }) => (
      <Link
        href={`/bills/${row.original.id}`}
        className="font-mono font-medium hover:underline underline-offset-2"
      >
        {row.original.bill_number}
      </Link>
    ),
  },
  {
    accessorKey: 'vendor_name',
    header: 'Vendor',
    cell: ({ row }) => <span className="text-sm">{row.original.vendor_name ?? '—'}</span>,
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
    accessorKey: 'bill_date',
    header: 'Bill Date',
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {new Date(row.original.bill_date + 'T00:00:00').toLocaleDateString()}
      </span>
    ),
  },
  {
    accessorKey: 'due_date',
    header: 'Due Date',
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {row.original.due_date
          ? new Date(row.original.due_date + 'T00:00:00').toLocaleDateString()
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
    accessorKey: 'amount_paid',
    header: 'Paid',
    cell: ({ row }) => (
      <span className="tabular-nums text-sm text-muted-foreground">
        {Number(row.original.amount_paid).toLocaleString(undefined, {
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
