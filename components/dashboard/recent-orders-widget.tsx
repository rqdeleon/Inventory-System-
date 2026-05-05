import Link from 'next/link'
import { ShoppingCart, TrendingUp, ArrowRight, Clock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export type RecentOrder = {
  id: string
  number: string
  contact_name: string | null
  status: string
  total_amount: number
  order_date: string
}

interface RecentOrdersWidgetProps {
  purchaseOrders: RecentOrder[]
  salesOrders: RecentOrder[]
}

const STATUS_BADGE: Record<string, string> = {
  draft:      'bg-muted text-muted-foreground',
  confirmed:  'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-amber-50 text-amber-700 border-amber-200',
  completed:  'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled:  'bg-rose-50 text-rose-700 border-rose-200',
}

function OrderRow({ order, href }: { order: RecentOrder; href: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-0">
      <div className="min-w-0 flex-1">
        <Link href={href} className="text-sm font-medium hover:underline underline-offset-2">
          {order.number}
        </Link>
        <p className="text-xs text-muted-foreground truncate">
          {order.contact_name ?? '—'}
        </p>
      </div>
      <div className="shrink-0 flex flex-col items-end gap-1">
        <Badge
          variant="outline"
          className={`text-xs capitalize px-1.5 py-0 ${STATUS_BADGE[order.status] ?? ''}`}
        >
          {order.status}
        </Badge>
        <span className="text-xs tabular-nums text-muted-foreground">
          {Number(order.total_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </span>
      </div>
    </div>
  )
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
      <Clock className="h-8 w-8 mb-2 opacity-30" />
      <p className="text-sm">No {label} yet</p>
    </div>
  )
}

export function RecentOrdersWidget({ purchaseOrders, salesOrders }: RecentOrdersWidgetProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Recent Orders</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 pt-0">
        <Tabs defaultValue="purchases">
          <TabsList className="w-full">
            <TabsTrigger value="purchases" className="flex-1 gap-1.5 text-xs">
              <ShoppingCart className="h-3 w-3" />
              Purchases
            </TabsTrigger>
            <TabsTrigger value="sales" className="flex-1 gap-1.5 text-xs">
              <TrendingUp className="h-3 w-3" />
              Sales
            </TabsTrigger>
          </TabsList>

          <TabsContent value="purchases" className="mt-3">
            {purchaseOrders.length === 0 ? (
              <EmptyState label="purchase orders" />
            ) : (
              purchaseOrders.map((po) => (
                <OrderRow key={po.id} order={po} href={`/purchases/${po.id}`} />
              ))
            )}
            <Button variant="ghost" size="sm" className="mt-3 w-full text-xs gap-1" asChild>
              <Link href="/purchases">
                All purchase orders <ArrowRight className="h-3 w-3" />
              </Link>
            </Button>
          </TabsContent>

          <TabsContent value="sales" className="mt-3">
            {salesOrders.length === 0 ? (
              <EmptyState label="sales orders" />
            ) : (
              salesOrders.map((so) => (
                <OrderRow key={so.id} order={so} href={`/sales/${so.id}`} />
              ))
            )}
            <Button variant="ghost" size="sm" className="mt-3 w-full text-xs gap-1" asChild>
              <Link href="/sales">
                All sales orders <ArrowRight className="h-3 w-3" />
              </Link>
            </Button>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
