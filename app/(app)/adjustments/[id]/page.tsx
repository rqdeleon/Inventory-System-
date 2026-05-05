import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, SlidersHorizontal } from 'lucide-react'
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
import {
  REASON_LABEL,
  REASON_BADGE,
  type AdjustmentReason,
} from '@/components/inventory/adjustments/columns'

export default async function AdjustmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAuth()
  const { id } = await params
  const supabase = await createClient()

  const { data: rawAdj } = await supabase
    .from('stock_adjustments')
    .select(
      'id, adj_number, reason, notes, adjusted_at, warehouse:warehouses(id, name), adjusted_by, stock_adjustment_lines(id, quantity_change, quantity_before, quantity_after, item:items(id, name, sku, unit:units(abbreviation)))'
    )
    .eq('id', id)
    .single()

  type RawLine = {
    id: string
    quantity_change: number
    quantity_before: number
    quantity_after: number
    item:
      | {
          id: string
          name: string
          sku: string
          unit: { abbreviation: string } | { abbreviation: string }[] | null
        }
      | {
          id: string
          name: string
          sku: string
          unit: { abbreviation: string } | { abbreviation: string }[] | null
        }[]
      | null
  }

  type RawAdj = {
    id: string
    adj_number: string
    reason: string
    notes: string | null
    adjusted_at: string
    adjusted_by: string | null
    warehouse: { id: string; name: string } | { id: string; name: string }[] | null
    stock_adjustment_lines: RawLine[]
  }

  const adj = rawAdj as unknown as RawAdj | null
  if (!adj) notFound()

  const warehouse = Array.isArray(adj.warehouse) ? adj.warehouse[0] : adj.warehouse
  const reason = adj.reason as AdjustmentReason

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back + header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href="/adjustments">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="rounded-lg bg-muted p-2">
            <SlidersHorizontal className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight font-mono">{adj.adj_number}</h1>
              <Badge variant="outline" className={`text-xs ${REASON_BADGE[reason]}`}>
                {REASON_LABEL[reason]}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {warehouse?.name ?? '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Adjustment Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <Row
            label="Date"
            value={new Date(adj.adjusted_at).toLocaleString()}
          />
          <Row label="Warehouse" value={warehouse?.name ?? '—'} />
          <Row label="Reason" value={REASON_LABEL[reason]} />
          {adj.notes && <Row label="Notes" value={adj.notes} />}
        </CardContent>
      </Card>

      {/* Line items */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Adjusted Items</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Before</TableHead>
                <TableHead className="text-right">Change</TableHead>
                <TableHead className="text-right">After</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adj.stock_adjustment_lines.map((line) => {
                const item = Array.isArray(line.item) ? line.item[0] : line.item
                const unit = item
                  ? Array.isArray((item as { unit: unknown }).unit)
                    ? (
                        (item as { unit: { abbreviation: string }[] }).unit[0]
                          ?.abbreviation ?? ''
                      )
                    : (
                        (item as { unit: { abbreviation: string } | null }).unit
                          ?.abbreviation ?? ''
                      )
                  : ''
                const change = Number(line.quantity_change)
                const isPositive = change > 0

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
                      {Number(line.quantity_before).toLocaleString()}
                    </TableCell>
                    <TableCell
                      className={`text-right tabular-nums font-semibold ${
                        isPositive ? 'text-green-600' : 'text-destructive'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {change.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(line.quantity_after).toLocaleString()}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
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
