import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ShoppingCart } from 'lucide-react'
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
import { SOActions } from '@/components/inventory/sales/so-actions'
import { STATUS_BADGE, STATUS_LABEL, type OrderStatus } from '@/components/inventory/sales/columns'

export default async function SalesOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAuth()
  const { id } = await params
  const supabase = await createClient()

  const { data: rawSo } = await supabase
    .from('sales_orders')
    .select('id, so_number, status, order_date, expected_date, shipped_date, notes, subtotal, total_amount, customer:contacts(id, name, company_name, email, phone), warehouse:warehouses(name), sales_order_lines(id, quantity, unit_price, item:items(id, name, sku, unit:units(abbreviation)))')
    .eq('id', id)
    .single()

  type RawLine = {
    id: string
    quantity: number
    unit_price: number
    item: { id: string; name: string; sku: string; unit: { abbreviation: string } | { abbreviation: string }[] | null } | { id: string; name: string; sku: string; unit: { abbreviation: string } | { abbreviation: string }[] | null }[] | null
  }

  type RawSO = {
    id: string
    so_number: string
    status: string
    order_date: string
    expected_date: string | null
    shipped_date: string | null
    notes: string | null
    subtotal: number
    total_amount: number
    customer: { id: string; name: string; company_name: string | null; email: string | null; phone: string | null } | { id: string; name: string; company_name: string | null; email: string | null; phone: string | null }[] | null
    warehouse: { name: string } | { name: string }[] | null
    sales_order_lines: RawLine[]
  }

  const so = rawSo as unknown as RawSO | null
  if (!so) notFound()

  const customer = Array.isArray(so.customer) ? so.customer[0] : so.customer
  const warehouse = Array.isArray(so.warehouse) ? so.warehouse[0] : so.warehouse
  const status = so.status as OrderStatus

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back + header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href="/sales">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="rounded-lg bg-muted p-2">
            <ShoppingCart className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight font-mono">{so.so_number}</h1>
              <Badge
                variant="outline"
                className={`text-xs ${STATUS_BADGE[status]}`}
              >
                {STATUS_LABEL[status]}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {customer
                ? (customer as { company_name: string | null; name: string }).company_name ||
                  (customer as { name: string }).name
                : '—'}
            </p>
          </div>
        </div>

        <SOActions id={so.id} status={status} />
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
              value={new Date(so.order_date + 'T00:00:00').toLocaleDateString()}
            />
            {so.expected_date && (
              <Row
                label="Expected Date"
                value={new Date(so.expected_date + 'T00:00:00').toLocaleDateString()}
              />
            )}
            {so.shipped_date && (
              <Row
                label="Shipped Date"
                value={new Date(so.shipped_date + 'T00:00:00').toLocaleDateString()}
              />
            )}
            <Row
              label="Warehouse"
              value={(warehouse as { name: string } | null)?.name ?? '—'}
            />
            {so.notes && <Row label="Notes" value={so.notes} />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {customer ? (
              <>
                <Row label="Name" value={(customer as { name: string }).name} />
                {(customer as { company_name: string | null }).company_name && (
                  <Row label="Company" value={(customer as { company_name: string }).company_name} />
                )}
                {(customer as { email: string | null }).email && (
                  <Row
                    label="Email"
                    value={
                      <a
                        href={`mailto:${(customer as { email: string }).email}`}
                        className="text-primary hover:underline underline-offset-2"
                      >
                        {(customer as { email: string }).email}
                      </a>
                    }
                  />
                )}
                {(customer as { phone: string | null }).phone && (
                  <Row label="Phone" value={(customer as { phone: string }).phone} />
                )}
              </>
            ) : (
              <p className="text-muted-foreground">No customer info</p>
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
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-right">Line Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {so.sales_order_lines.map((line) => {
                const item = Array.isArray(line.item) ? line.item[0] : line.item
                const unit = item
                  ? Array.isArray((item as { unit: unknown }).unit)
                    ? ((item as { unit: { abbreviation: string }[] }).unit[0]?.abbreviation ?? '')
                    : ((item as { unit: { abbreviation: string } | null }).unit?.abbreviation ?? '')
                  : ''
                const lineTotal = Number(line.quantity) * Number(line.unit_price)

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
                      {Number(line.quantity).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(line.unit_price).toLocaleString(undefined, {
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
                  {Number(so.subtotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between gap-8 font-semibold border-t border-border pt-1 mt-1">
                <span>Total</span>
                <span className="tabular-nums">
                  {Number(so.total_amount).toLocaleString(undefined, {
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
