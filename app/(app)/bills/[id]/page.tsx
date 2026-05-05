import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Receipt } from 'lucide-react'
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
import { BillActions } from '@/components/inventory/bills/bill-actions'
import { STATUS_BADGE, STATUS_LABEL, type BillStatus } from '@/components/inventory/bills/columns'

export default async function BillDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAuth()
  const { id } = await params
  const supabase = await createClient()

  const { data: rawBill } = await supabase
    .from('bills')
    .select('id, bill_number, status, bill_date, due_date, notes, subtotal, total_amount, amount_paid, vendor:contacts(id, name, company_name, email, phone), bill_lines(id, quantity, unit_cost, item:items(id, name, sku, unit:units(abbreviation)))')
    .eq('id', id)
    .single()

  type RawLine = {
    id: string
    quantity: number
    unit_cost: number
    item: { id: string; name: string; sku: string; unit: { abbreviation: string } | { abbreviation: string }[] | null } | { id: string; name: string; sku: string; unit: { abbreviation: string } | { abbreviation: string }[] | null }[] | null
  }

  type RawBill = {
    id: string
    bill_number: string
    status: string
    bill_date: string
    due_date: string | null
    notes: string | null
    subtotal: number
    total_amount: number
    amount_paid: number
    vendor: { id: string; name: string; company_name: string | null; email: string | null; phone: string | null } | { id: string; name: string; company_name: string | null; email: string | null; phone: string | null }[] | null
    bill_lines: RawLine[]
  }

  const bill = rawBill as unknown as RawBill | null
  if (!bill) notFound()

  const vendor = Array.isArray(bill.vendor) ? bill.vendor[0] : bill.vendor
  const status = bill.status as BillStatus
  const balanceDue = Number(bill.total_amount) - Number(bill.amount_paid)

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back + header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href="/bills">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="rounded-lg bg-muted p-2">
            <Receipt className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight font-mono">{bill.bill_number}</h1>
              <Badge variant="outline" className={`text-xs ${STATUS_BADGE[status]}`}>
                {STATUS_LABEL[status]}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {vendor
                ? (vendor as { company_name: string | null }).company_name ||
                  (vendor as { name: string }).name
                : '—'}
            </p>
          </div>
        </div>

        <BillActions id={bill.id} status={status} />
      </div>

      {/* Details grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Bill Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row
              label="Bill Date"
              value={new Date(bill.bill_date + 'T00:00:00').toLocaleDateString()}
            />
            {bill.due_date && (
              <Row
                label="Due Date"
                value={new Date(bill.due_date + 'T00:00:00').toLocaleDateString()}
              />
            )}
            {bill.notes && <Row label="Notes" value={bill.notes} />}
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
                  <Row
                    label="Company"
                    value={(vendor as { company_name: string }).company_name}
                  />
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
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Unit Cost</TableHead>
                <TableHead className="text-right">Line Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bill.bill_lines.map((line) => {
                const item = Array.isArray(line.item) ? line.item[0] : line.item
                const unit = item
                  ? Array.isArray((item as { unit: unknown }).unit)
                    ? ((item as { unit: { abbreviation: string }[] }).unit[0]?.abbreviation ?? '')
                    : ((item as { unit: { abbreviation: string } | null }).unit?.abbreviation ?? '')
                  : ''
                const lineTotal = Number(line.quantity) * Number(line.unit_cost)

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
                  {Number(bill.subtotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between gap-8 font-semibold border-t border-border pt-1 mt-1">
                <span>Total</span>
                <span className="tabular-nums">
                  {Number(bill.total_amount).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
              {Number(bill.amount_paid) > 0 && (
                <div className="flex justify-between gap-8 text-muted-foreground">
                  <span>Amount Paid</span>
                  <span className="tabular-nums">
                    {Number(bill.amount_paid).toLocaleString(undefined, {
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
