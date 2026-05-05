'use client'

import { useState, useTransition } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { updateUserRole, toggleUserActive } from '@/lib/actions/users'
import type { AppRole } from '@/types'

export type UserRow = {
  id: string
  name: string | null
  email: string
  role: AppRole
  is_active: boolean
  created_at: string
}

const ROLE_LABEL: Record<AppRole, string> = {
  admin: 'Admin',
  manager: 'Manager',
  staff: 'Staff',
  viewer: 'Viewer',
}

const ROLE_BADGE: Record<AppRole, string> = {
  admin: 'border-rose-400/40 text-rose-600 bg-rose-50 dark:bg-rose-950/30',
  manager: 'border-amber-400/40 text-amber-600 bg-amber-50 dark:bg-amber-950/30',
  staff: 'border-blue-400/40 text-blue-600 bg-blue-50 dark:bg-blue-950/30',
  viewer: 'border-border text-muted-foreground',
}

function RoleCell({ row, currentUserId }: { row: { original: UserRow }; currentUserId: string }) {
  const [isPending, startTransition] = useTransition()
  const [role, setRole] = useState<AppRole>(row.original.role)
  const isSelf = row.original.id === currentUserId

  function handleRoleChange(newRole: string) {
    const typed = newRole as AppRole
    const prev = role
    setRole(typed)
    startTransition(async () => {
      const result = await updateUserRole(row.original.id, typed)
      if ('error' in result) {
        setRole(prev)
        toast.error(result.error)
      } else {
        toast.success(`Role updated to ${ROLE_LABEL[typed]}.`)
      }
    })
  }

  if (isSelf) {
    return (
      <span
        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${ROLE_BADGE[role]}`}
      >
        {ROLE_LABEL[role]}
      </span>
    )
  }

  return (
    <Select value={role} onValueChange={handleRoleChange} disabled={isPending}>
      <SelectTrigger className="h-7 w-32 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="admin">Admin</SelectItem>
        <SelectItem value="manager">Manager</SelectItem>
        <SelectItem value="staff">Staff</SelectItem>
        <SelectItem value="viewer">Viewer</SelectItem>
      </SelectContent>
    </Select>
  )
}

function ActiveCell({ row, currentUserId }: { row: { original: UserRow }; currentUserId: string }) {
  const [isPending, startTransition] = useTransition()
  const [isActive, setIsActive] = useState(row.original.is_active)
  const isSelf = row.original.id === currentUserId

  function handleToggle() {
    const next = !isActive
    setIsActive(next)
    startTransition(async () => {
      const result = await toggleUserActive(row.original.id, next)
      if ('error' in result) {
        setIsActive(isActive)
        toast.error(result.error)
      }
    })
  }

  if (isSelf) {
    return (
      <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium border-green-400/40 text-green-600 bg-green-50 dark:bg-green-950/30">
        Active
      </span>
    )
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className={`h-6 px-2 text-xs rounded-full border ${
        isActive
          ? 'border-green-400/40 text-green-600 bg-green-50 hover:bg-green-100 dark:bg-green-950/30 dark:hover:bg-green-950/50'
          : 'border-border text-muted-foreground hover:bg-muted'
      }`}
      onClick={handleToggle}
      disabled={isPending}
    >
      {isActive ? 'Active' : 'Inactive'}
    </Button>
  )
}

export function createColumns(currentUserId: string): ColumnDef<UserRow>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.name ?? '—'}</div>
          <div className="text-xs text-muted-foreground">{row.original.email}</div>
        </div>
      ),
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }) => <RoleCell row={row} currentUserId={currentUserId} />,
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }) => <ActiveCell row={row} currentUserId={currentUserId} />,
    },
    {
      accessorKey: 'created_at',
      header: 'Joined',
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground tabular-nums">
          {new Date(row.original.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ]
}
