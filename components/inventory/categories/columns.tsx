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
import { CategoryFormDialog } from './category-form-dialog'
import { ConfirmDeleteDialog } from '@/components/inventory/confirm-delete-dialog'
import { deleteCategory } from '@/lib/actions/categories'

export type CategoryRow = {
  id: string
  name: string
  description: string | null
  parent_id: string | null
  parent_name: string | null
  created_at: string
}

function ActionsCell({ row, allCategories }: { row: CategoryRow; allCategories: CategoryRow[] }) {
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

      <CategoryFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        defaultValues={row}
        allCategories={allCategories.filter((c) => c.id !== row.id)}
      />

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete category"
        description={`Delete "${row.name}"? Items using this category will have it removed.`}
        onConfirm={() => deleteCategory(row.id)}
      />
    </>
  )
}

export function getCategoryColumns(allCategories: CategoryRow[]): ColumnDef<CategoryRow>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    {
      accessorKey: 'parent_name',
      header: 'Parent',
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.parent_name ?? '—'}</span>
      ),
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }) => (
        <span className="text-muted-foreground truncate max-w-xs block">
          {row.original.description ?? '—'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => <ActionsCell row={row.original} allCategories={allCategories} />,
    },
  ]
}
