'use client'

import { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Eye, PowerOff } from 'lucide-react'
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
import { deleteItem } from '@/lib/actions/items'

export type ItemRow = {
  id: string
  sku: string
  name: string
  category_name: string | null
  unit_abbreviation: string | null
  cost_price: number
  selling_price: number
  reorder_point: number
  quantity_available: number
  is_active: boolean
}

function ActionsCell({ row }: { row: ItemRow }) {
  const [deactivateOpen, setDeactivateOpen] = useState(false)
  const router = useRouter()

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
            <Link href={`/items/${row.id}`}>
              <Eye className="mr-2 h-4 w-4" />
              View
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/items/${row.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </DropdownMenuItem>
          {row.is_active && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setDeactivateOpen(true)}
              >
                <PowerOff className="mr-2 h-4 w-4" />
                Deactivate
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDeleteDialog
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="Deactivate item"
        description={`Deactivate "${row.name}"? It will be hidden from new orders but existing data is preserved.`}
        onConfirm={() => deleteItem(row.id)}
      />
    </>
  )
}

export const itemColumns: ColumnDef<ItemRow>[] = [
  {
    accessorKey: 'sku',
    header: 'SKU',
    cell: ({ row }) => (
      <span className="font-mono text-sm text-muted-foreground">{row.original.sku}</span>
    ),
  },
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => (
      <Link
        href={`/items/${row.original.id}`}
        className="font-medium hover:underline underline-offset-2"
      >
        {row.original.name}
      </Link>
    ),
  },
  {
    accessorKey: 'category_name',
    header: 'Category',
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.category_name ?? '—'}</span>
    ),
  },
  {
    accessorKey: 'quantity_available',
    header: 'On Hand',
    cell: ({ row }) => {
      const qty = row.original.quantity_available
      const reorder = row.original.reorder_point
      const isLow = qty <= reorder && reorder > 0
      return (
        <span className={isLow ? 'text-rose-600 font-medium' : ''}>
          {qty.toLocaleString()}{' '}
          {row.original.unit_abbreviation && (
            <span className="text-muted-foreground text-xs">{row.original.unit_abbreviation}</span>
          )}
        </span>
      )
    },
  },
  {
    accessorKey: 'selling_price',
    header: 'Price',
    cell: ({ row }) => (
      <span className="tabular-nums">
        {Number(row.original.selling_price).toLocaleString(undefined, {
          minimumFractionDigits: 2,
        })}
      </span>
    ),
  },
  {
    accessorKey: 'is_active',
    header: 'Status',
    cell: ({ row }) =>
      row.original.is_active ? (
        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">
          Active
        </Badge>
      ) : (
        <Badge variant="outline" className="bg-muted text-muted-foreground text-xs">
          Inactive
        </Badge>
      ),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => <ActionsCell row={row.original} />,
  },
]
