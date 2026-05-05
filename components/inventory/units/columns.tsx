'use client'

import { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { UnitFormDialog } from './unit-form-dialog'
import { ConfirmDeleteDialog } from '@/components/inventory/confirm-delete-dialog'
import { deleteUnit } from '@/lib/actions/units'

export type UnitRow = {
  id: string
  name: string
  abbreviation: string
  created_at: string
}

function ActionsCell({ row }: { row: UnitRow }) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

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
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <UnitFormDialog open={editOpen} onOpenChange={setEditOpen} defaultValues={row} />

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete unit"
        description={`Delete "${row.name}"? This may break items that use this unit.`}
        onConfirm={() => deleteUnit(row.id)}
      />
    </>
  )
}

export const unitColumns: ColumnDef<UnitRow>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
  },
  {
    accessorKey: 'abbreviation',
    header: 'Abbreviation',
    cell: ({ row }) => (
      <span className="font-mono text-sm bg-muted px-1.5 py-0.5 rounded">
        {row.original.abbreviation}
      </span>
    ),
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => <ActionsCell row={row.original} />,
  },
]
