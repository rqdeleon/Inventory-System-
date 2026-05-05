import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, FileText } from 'lucide-react'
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
import { InvoiceActions } from '@/components/inventory/invoices/invoice-actions'
import { STATUS_BADGE, STATUS_LABEL, type InvoiceStatus } from '@/components/inventory/invoices/columns'

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAuth()
  const { id } = await params
  const supabase = await createClient()

  const { data: rawInv } = await supabase
    .from('invoices')
    .select('id, invoice_number, status, invoice_date, due_date, notes, subtotal, total_amount, amount_paid, customer:contacts(id, name, company_name, email, phone), invoice_lines(id, quantity, unit_price, item:items(id, name, sku, unit:units(abbreviation)))')
    .eq('id', id)
    .single()

  type RawLine = {
    id: string
    quantity: number
    unit_price: number
    item: { id: string; name: string; sku: string; unit: { abbreviation: string } | { abbreviation: string }[] | null } | { id: string; name: string; sku: string; unit: { abbreviation: string } | { abbreviation: string }[] | null }[] | null
  }

  type RawInvoice = {
    id: string
    invoice_number: string
    status: string
    invoice_date: string
    due_date: string | null
    notes: string | null
    subtotal: number
    total_amount: number
    amount_paid: number
    customer: { id: string; name: string; company_name: string | null; email: string | null; phone: string | null } | { id: string; name: string; company_name: string | null; email: string | null; phone: string | null }[] | null
    invoice_lines: RawLine[]
  }

  const inv = rawInv as unknown as RawInvoice | null
  if (!inv) notFound()

  const customer = Array.isArray(inv.customer) ? inv.customer[0] : inv.customer
  const status = inv.status as InvoiceStatus
  const balanceDue = Number(inv.total_amount) - Number(inv.amount_paid)

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back + header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href="/invoices">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="rounded-lg bg-muted p-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight font-mono">{inv.invoice_number}</h1>
              <Badge variant="outline" className={`text-xs ${STATUS_BADGE[status]}`}>
                {STATUS_LABEL[status]}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {customer
                ? (customer as { company_name: string | null }).company_name ||
                  (customer as { name: string }).name
                : '—'}
            </p>
          </div>
        </div>

        <InvoiceActions id={inv.id} status={status} />
      </div>

      {/* Details grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Invoice Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row
              label="Invoice Date"
              value={new Date(inv.invoice_date + 'T00:00:00').toLocaleDateString()}
            />
            {inv.due_date && (
              <Row
                label="Due Date"
                value={new Date(inv.due_date + 'T00:00:00').toLocaleDateString()}
              />
            )}
            {inv.notes && <Row label="Notes" value={inv.notes} />}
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
                  <Row
                    label="Company"
                    value={(customer as { company_name: string }).company_name}
                  />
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
              {inv.invoice_lines.map((line) => {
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
                  {Number(inv.subtotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between gap-8 font-semibold border-t border-border pt-1 mt-1">
                <span>Total</span>
                <span className="tabular-nums">
                  {Number(inv.total_amount).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
              {Number(inv.amount_paid) > 0 && (
                <div className="flex justify-between gap-8 text-muted-foreground">
                  <span>Amount Paid</span>
                  <span className="tabular-nums">
                    {Number(inv.amount_paid).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              )}
              {balanceDue > 0 && (
                <div className="flex justify-between gap-8 font-semibold text-destructive">
                  <span>Balance Due</span>
                  <span className="tabular-nums">
                    {balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}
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
