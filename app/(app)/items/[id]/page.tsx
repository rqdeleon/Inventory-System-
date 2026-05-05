import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Pencil, Package } from 'lucide-react'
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

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAuth()
  const { id } = await params
  const supabase = await createClient()

  const { data: rawItem } = await supabase
    .from('items')
    .select('id, sku, name, description, is_active, cost_price, selling_price, reorder_point, image_url, category:categories(name), unit:units(name, abbreviation), item_warehouse_stock(quantity_on_hand, quantity_reserved, quantity_available, warehouse:warehouses(name))')
    .eq('id', id)
    .single()

  type RawItem = {
    id: string; sku: string; name: string; description: string | null; is_active: boolean
    cost_price: number; selling_price: number; reorder_point: number; image_url: string | null
    category: { name: string } | { name: string }[] | null
    unit: { name: string; abbreviation: string } | { name: string; abbreviation: string }[] | null
    item_warehouse_stock: {
      quantity_on_hand: number; quantity_reserved: number; quantity_available: number
      warehouse: { name: string } | { name: string }[] | null
    }[]
  }

  const item = rawItem as unknown as RawItem | null

  if (!item) notFound()

  const category = Array.isArray(item.category) ? item.category[0] : item.category
  const unit = Array.isArray(item.unit) ? item.unit[0] : item.unit
  const stock = (item.item_warehouse_stock ?? []) as {
    quantity_on_hand: number
    quantity_reserved: number
    quantity_available: number
    warehouse: { name: string } | { name: string }[] | null
  }[]

  const totalAvailable = stock.reduce((s, w) => s + (w.quantity_available ?? 0), 0)

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-muted p-2">
            <Package className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{item.name}</h1>
            <p className="text-sm text-muted-foreground font-mono">{item.sku}</p>
          </div>
          <Badge
            variant="outline"
            className={
              item.is_active
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-muted text-muted-foreground'
            }
          >
            {item.is_active ? 'Active' : 'Inactive'}
          </Badge>
        </div>
        <Button asChild>
          <Link href={`/items/${id}/edit`}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Link>
        </Button>
      </div>

      {/* Details */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Category" value={(category as { name: string } | null)?.name ?? '—'} />
            <Row
              label="Unit"
              value={
                unit
                  ? `${(unit as { name: string }).name} (${(unit as { abbreviation: string }).abbreviation})`
                  : '—'
              }
            />
            {item.description && <Row label="Description" value={item.description} />}
            {item.image_url && (
              <Row
                label="Image"
                value={
                  <a
                    href={item.image_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline underline-offset-2 truncate block max-w-xs"
                  >
                    {item.image_url}
                  </a>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pricing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row
              label="Cost Price"
              value={Number(item.cost_price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            />
            <Row
              label="Selling Price"
              value={Number(item.selling_price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            />
            <Row label="Reorder Point" value={Number(item.reorder_point).toLocaleString()} />
            <Row
              label="Total On Hand"
              value={
                <span className={totalAvailable <= Number(item.reorder_point) && Number(item.reorder_point) > 0 ? 'text-rose-600 font-semibold' : 'font-semibold'}>
                  {totalAvailable.toLocaleString()}
                </span>
              }
            />
          </CardContent>
        </Card>
      </div>

      {/* Stock per warehouse */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Stock by Warehouse</CardTitle>
        </CardHeader>
        <CardContent>
          {stock.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No stock records yet. Stock is created when you receive a purchase order.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Warehouse</TableHead>
                  <TableHead className="text-right">On Hand</TableHead>
                  <TableHead className="text-right">Reserved</TableHead>
                  <TableHead className="text-right">Available</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stock.map((s, i) => {
                  const wh = Array.isArray(s.warehouse) ? s.warehouse[0] : s.warehouse
                  return (
                    <TableRow key={i}>
                      <TableCell>{(wh as { name: string } | null)?.name ?? '—'}</TableCell>
                      <TableCell className="text-right tabular-nums">{s.quantity_on_hand}</TableCell>
                      <TableCell className="text-right tabular-nums">{s.quantity_reserved}</TableCell>
                      <TableCell className="text-right tabular-nums font-medium">{s.quantity_available}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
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
