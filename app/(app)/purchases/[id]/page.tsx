import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ShoppingBag } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { POActions } from '@/components/inventory/purchases/po-actions'
import { STATUS_BADGE, STATUS_LABEL, type OrderStatus } from '@/components/inventory/purchases/columns'

export default async function PurchaseOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAuth()
  const { id } = await params
  const supabase = await createClient()

  const { data: rawPo } = await supabase
    .from('purchase_orders')
    .select('id, po_number, status, order_date, expected_date, received_date, notes, subtotal, total_amount, vendor:contacts(id, name, company_name, email, phone), warehouse:warehouses(name), purchase_order_lines(id, quantity_ordered, quantity_received, unit_cost, item:items(id, name, sku, unit:units(abbreviation)))')
    .eq('id', id)
    .single()

  type RawLine = {
    id: string
    quantity_ordered: number
    quantity_received: number
    unit_cost: number
    item: { id: string; name: string; sku: string; unit: { abbreviation: string } | { abbreviation: string }[] | null } | { id: string; name: string; sku: string; unit: { abbreviation: string } | { abbreviation: string }[] | null }[] | null
  }

  type RawPO = {
    id: string
    po_number: string
    status: string
    order_date: string
    expected_date: string | null
    received_date: string | null
    notes: string | null
    subtotal: number
    total_amount: number
    vendor: { id: string; name: string; company_name: string | null; email: string | null; phone: string | null } | { id: string; name: string; company_name: string | null; email: string | null; phone: string | null }[] | null
    warehouse: { name: string } | { name: string }[] | null
    purchase_order_lines: RawLine[]
  }

  const po = rawPo as unknown as RawPO | null
  if (!po) notFound()

  const vendor = Array.isArray(po.vendor) ? po.vendor[0] : po.vendor
  const warehouse = Array.isArray(po.warehouse) ? po.warehouse[0] : po.warehouse
  const status = po.status as OrderStatus

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back + header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href="/purchases">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="rounded-lg bg-muted p-2">
            <ShoppingBag className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight font-mono">{po.po_number}</h1>
              <Badge
                variant="outline"
                className={`text-xs ${STATUS_BADGE[status]}`}
              >
                {STATUS_LABEL[status]}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {vendor
                ? (vendor as { company_name: string | null; name: string }).company_name ||
                  (vendor as { name: string }).name
                : '—'}
            </p>
          </div>
        </div>

        <POActions id={po.id} status={status} />
      </div>

      {/* Details grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Order Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row
              label="Order Date"
              value={new Date(po.order_date + 'T00:00:00').toLocaleDateString()}
            />
            {po.expected_date && (
              <Row
                label="Expected Date"
                value={new Date(po.expected_date + 'T00:00:00').toLocaleDateString()}
              />
            )}
            {po.received_date && (
              <Row
                label="Received Date"
                value={new Date(po.received_date + 'T00:00:00').toLocaleDateString()}
              />
            )}
            <Row
              label="Warehouse"
              value={(warehouse as { name: string } | null)?.name ?? '—'}
            />
            {po.notes && <Row label="Notes" value={po.notes} />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Vendor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {vendor ? (
              <>
                <Row label="Name" value={(vendor as { name: string }).name} />
                {(vendor as { company_name: string | null }).company_name && (
                  <Row label="Company" value={(vendor as { company_name: string }).company_name} />
                )}
                {(vendor as { email: string | null }).email && (
                  <Row
                    label="Email"
                    value={
                      <a
                        href={`mailto:${(vendor as { email: string }).email}`}
                        className="text-primary hover:underline underline-offset-2"
                      >
                        {(vendor as { email: string }).email}
                      </a>
                    }
                  />
                )}
                {(vendor as { phone: string | null }).phone && (
                  <Row label="Phone" value={(vendor as { phone: string }).phone} />
                )}
              </>
            ) : (
              <p className="text-muted-foreground">No vendor info</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Line items */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Line Items</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Qty Ordered</TableHead>
                <TableHead className="text-right">Unit Cost</TableHead>
                <TableHead className="text-right">Line Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {po.purchase_order_lines.map((line) => {
                const item = Array.isArray(line.item) ? line.item[0] : line.item
                const unit = item
                  ? Array.isArray((item as { unit: unknown }).unit)
                    ? ((item as { unit: { abbreviation: string }[] }).unit[0]?.abbreviation ?? '')
                    : ((item as { unit: { abbreviation: string } | null }).unit?.abbreviation ?? '')
                  : ''
                const lineTotal = Number(line.quantity_ordered) * Number(line.unit_cost)

                return (
                  <TableRow key={line.id}>
                    <TableCell className="font-medium">
                      {item ? (item as { name: string }).name : '—'}
                      {unit && (
                        <span className="ml-1 text-xs text-muted-foreground">({unit})</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {item ? (item as { sku: string }).sku : '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(line.quantity_ordered).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(line.unit_cost).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          {/* Totals footer */}
          <div className="border-t border-border px-4 py-3 flex justify-end">
            <div className="space-y-1 text-sm min-w-48">
              <div className="flex justify-between gap-8">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="tabular-nums">
                  {Number(po.subtotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between gap-8 font-semibold border-t border-border pt-1 mt-1">
                <span>Total</span>
                <span className="tabular-nums">
                  {Number(po.total_amount).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  )
}
