import Link from 'next/link'
import { AlertTriangle, ArrowRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export type LowStockItem = {
  id: string
  name: string
  sku: string
  reorder_point: number
  quantity_available: number
}

interface LowStockWidgetProps {
  items: LowStockItem[]
}

function StockLevel({ available, reorder }: { available: number; reorder: number }) {
  const pct = reorder > 0 ? Math.min((available / reorder) * 100, 100) : 0
  const color =
    available <= 0
      ? 'bg-rose-500'
      : pct < 50
      ? 'bg-amber-500'
      : 'bg-yellow-400'

  return (
    <div className="flex items-center gap-2 min-w-28">
      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs tabular-nums text-muted-foreground w-8 text-right">
        {available}
      </span>
    </div>
  )
}

export function LowStockWidget({ items }: LowStockWidgetProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          <CardTitle className="text-sm font-semibold">Low Stock Alerts</CardTitle>
        </div>
        {items.length > 0 && (
          <Badge variant="secondary" className="text-xs">
            {items.length} item{items.length !== 1 ? 's' : ''}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="flex-1">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
            <AlertTriangle className="h-8 w-8 mb-2 opacity-30" />
            <p className="text-sm">All items are well-stocked</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/items/${item.id}`}
                    className="text-sm font-medium truncate hover:underline underline-offset-2 block"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{item.sku}</p>
                </div>
                <div className="shrink-0 text-right">
                  <StockLevel available={item.quantity_available} reorder={item.reorder_point} />
                  <p className="text-xs text-muted-foreground mt-0.5">
                    min {item.reorder_point}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
        <Button variant="ghost" size="sm" className="mt-4 w-full text-xs gap-1" asChild>
          <Link href="/reports/low-stock">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}
