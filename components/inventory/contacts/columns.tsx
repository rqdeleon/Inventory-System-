'use client'

import { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2, Mail, Phone } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ContactFormDialog } from './contact-form-dialog'
import { ConfirmDeleteDialog } from '@/components/inventory/confirm-delete-dialog'
import { deleteContact } from '@/lib/actions/contacts'

export type ContactType = 'customer' | 'vendor' | 'both'

export type ContactRow = {
  id: string
  type: ContactType
  name: string
  company_name: string | null
  email: string | null
  phone: string | null
  address: string | null
  notes: string | null
  is_active: boolean
}

const TYPE_BADGE: Record<ContactType, string> = {
  customer: 'bg-blue-50 text-blue-700 border-blue-200',
  vendor: 'bg-violet-50 text-violet-700 border-violet-200',
  both: 'bg-amber-50 text-amber-700 border-amber-200',
}

const TYPE_LABEL: Record<ContactType, string> = {
  customer: 'Customer',
  vendor: 'Vendor',
  both: 'Both',
}

function ActionsCell({ row }: { row: ContactRow }) {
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
          {row.email && (
            <DropdownMenuItem asChild>
              <a href={`mailto:${row.email}`}>
                <Mail className="mr-2 h-4 w-4" />
                Send email
              </a>
            </DropdownMenuItem>
          )}
          {row.phone && (
            <DropdownMenuItem asChild>
              <a href={`tel:${row.phone}`}>
                <Phone className="mr-2 h-4 w-4" />
                Call
              </a>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ContactFormDialog open={editOpen} onOpenChange={setEditOpen} defaultValues={row} />

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete contact"
        description={`Delete "${row.name}"? This cannot be undone and may affect linked orders.`}
        onConfirm={() => deleteContact(row.id)}
      />
    </>
  )
}

export const contactColumns: ColumnDef<ContactRow>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => (
      <div>
        <p className="font-medium">{row.original.name}</p>
        {row.original.company_name && (
          <p className="text-xs text-muted-foreground">{row.original.company_name}</p>
        )}
      </div>
    ),
  },
  {
    accessorKey: 'type',
    header: 'Type',
    cell: ({ row }) => (
      <Badge variant="outline" className={`text-xs capitalize ${TYPE_BADGE[row.original.type]}`}>
        {TYPE_LABEL[row.original.type]}
      </Badge>
    ),
  },
  {
    accessorKey: 'email',
    header: 'Email',
    cell: ({ row }) =>
      row.original.email ? (
        <a
          href={`mailto:${row.original.email}`}
          className="text-sm hover:underline underline-offset-2 text-muted-foreground"
        >
          {row.original.email}
        </a>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: 'phone',
    header: 'Phone',
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">{row.original.phone ?? '—'}</span>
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
