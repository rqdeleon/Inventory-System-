'use client'

import { useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Plus, Users, ShoppingCart, Store } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/inventory/data-table'
import { contactColumns, type ContactRow } from './columns'
import { ContactFormDialog } from './contact-form-dialog'

interface ContactTableProps {
  data: ContactRow[]
  activeFilter: string | null
}

const TABS = [
  { key: null, label: 'All', icon: Users },
  { key: 'customer', label: 'Customers', icon: ShoppingCart },
  { key: 'vendor', label: 'Vendors', icon: Store },
] as const

export function ContactTable({ data, activeFilter }: ContactTableProps) {
  const [createOpen, setCreateOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function navigate(type: string | null) {
    const params = new URLSearchParams(searchParams.toString())
    if (type) {
      params.set('type', type)
    } else {
      params.delete('type')
    }
    router.push(`${pathname}?${params.toString()}`)
  }

  const defaultType =
    activeFilter === 'customer' ? 'customer' : activeFilter === 'vendor' ? 'vendor' : undefined

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contacts</h1>
          <p className="text-sm text-muted-foreground">Customers and vendors</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Contact
        </Button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 border-b border-border">
        {TABS.map(({ key, label, icon: Icon }) => {
          const isActive = key === activeFilter || (key === null && !activeFilter)
          return (
            <button
              key={String(key)}
              onClick={() => navigate(key)}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
                isActive
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          )
        })}
      </div>

      <DataTable
        columns={contactColumns}
        data={data}
        searchPlaceholder="Search by name, company or email…"
      />

      <ContactFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultType={defaultType}
      />
    </div>
  )
}
