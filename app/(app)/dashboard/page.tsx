import { Package, ShoppingCart, TrendingUp, AlertTriangle } from 'lucide-react'
import { format, subDays, startOfDay } from 'date-fns'
import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { KpiCard } from '@/components/dashboard/kpi-card'
import { LowStockWidget, type LowStockItem } from '@/components/dashboard/low-stock-widget'
import { RecentOrdersWidget, type RecentOrder } from '@/components/dashboard/recent-orders-widget'
import { StockActivityChart, type ActivityDay } from '@/components/dashboard/stock-activity-chart'

export default async function DashboardPage() {
  await requireAuth()
  const supabase = await createClient()

  const sevenDaysAgo = startOfDay(subDays(new Date(), 6)).toISOString()

  const [
    { count: itemCount },
    { count: openPoCount },
    { count: openSoCount },
    { data: itemsWithStock },
    { data: recentPoRows },
    { data: recentSoRows },
    { data: txnRows },
  ] = await Promise.all([
    supabase
      .from('items')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true),

    supabase
      .from('purchase_orders')
      .select('*', { count: 'exact', head: true })
      .in('status', ['draft', 'confirmed', 'processing']),

    supabase
      .from('sales_orders')
      .select('*', { count: 'exact', head: true })
      .in('status', ['draft', 'confirmed', 'processing']),

    // Items with their total stock to derive low-stock alerts
    supabase
      .from('items')
      .select('id, name, sku, reorder_point, item_warehouse_stock(quantity_available)')
      .eq('is_active', true)
      .gt('reorder_point', 0),

    // Recent purchase orders
    supabase
      .from('purchase_orders')
      .select('id, po_number, status, total_amount, order_date, contacts(name)')
      .order('created_at', { ascending: false })
      .limit(5),

    // Recent sales orders
    supabase
      .from('sales_orders')
      .select('id, so_number, status, total_amount, order_date, contacts(name)')
      .order('created_at', { ascending: false })
      .limit(5),

    // Stock transactions for last 7 days
    supabase
      .from('item_transactions')
      .select('transaction_type, quantity_change, created_at')
      .gte('created_at', sevenDaysAgo)
      .in('transaction_type', ['purchase_receipt', 'sale_fulfillment']),
  ])

  // ─── Derive low-stock items ──────────────────────────────────────────────
  const lowStockItems: LowStockItem[] = (itemsWithStock ?? [])
    .map((item) => {
      const totalAvailable = (item.item_warehouse_stock ?? []).reduce(
        (sum: number, s: { quantity_available: number | null }) => sum + (s.quantity_available ?? 0),
        0
      )
      return { id: item.id, name: item.name, sku: item.sku, reorder_point: item.reorder_point, quantity_available: totalAvailable }
    })
    .filter((item) => item.quantity_available <= item.reorder_point)
    .sort((a, b) => (a.quantity_available - a.reorder_point) - (b.quantity_available - b.reorder_point))
    .slice(0, 8)

  // ─── Shape recent POs ───────────────────────────────────────────────────
  const purchaseOrders: RecentOrder[] = (recentPoRows ?? []).map((po) => ({
    id: po.id,
    number: po.po_number,
    contact_name: Array.isArray(po.contacts) ? (po.contacts[0]?.name ?? null) : ((po.contacts as { name: string } | null)?.name ?? null),
    status: po.status,
    total_amount: po.total_amount,
    order_date: po.order_date,
  }))

  const salesOrders: RecentOrder[] = (recentSoRows ?? []).map((so) => ({
    id: so.id,
    number: so.so_number,
    contact_name: Array.isArray(so.contacts) ? (so.contacts[0]?.name ?? null) : ((so.contacts as { name: string } | null)?.name ?? null),
    status: so.status,
    total_amount: so.total_amount,
    order_date: so.order_date,
  }))

  // ─── Build last-7-days activity chart data ────────────────────────────
  const days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), 6 - i))
  const activityData: ActivityDay[] = days.map((day) => {
    const dayStr = format(day, 'yyyy-MM-dd')
    const dayTxns = (txnRows ?? []).filter((t) =>
      t.created_at.startsWith(dayStr)
    )
    const received  = dayTxns.filter((t) => t.transaction_type === 'purchase_receipt').reduce((s, t) => s + Math.abs(t.quantity_change), 0)
    const fulfilled = dayTxns.filter((t) => t.transaction_type === 'sale_fulfillment').reduce((s, t) => s + Math.abs(t.quantity_change), 0)
    return { day: format(day, 'EEE'), received, fulfilled }
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm">Overview of your inventory operations</p>
      </div>

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Active Items"
          value={itemCount ?? 0}
          icon={Package}
          iconColor="text-blue-600"
          subtitle="in product catalog"
        />
        <KpiCard
          title="Open Purchase Orders"
          value={openPoCount ?? 0}
          icon={ShoppingCart}
          iconColor="text-amber-600"
          subtitle="draft, confirmed, processing"
        />
        <KpiCard
          title="Open Sales Orders"
          value={openSoCount ?? 0}
          icon={TrendingUp}
          iconColor="text-emerald-600"
          subtitle="draft, confirmed, processing"
        />
        <KpiCard
          title="Low Stock Alerts"
          value={lowStockItems.length}
          icon={AlertTriangle}
          iconColor={lowStockItems.length > 0 ? 'text-rose-600' : 'text-muted-foreground'}
          subtitle={lowStockItems.length > 0 ? 'items below reorder point' : 'all items well-stocked'}
          trend={lowStockItems.length > 0 ? 'down' : 'neutral'}
          trendLabel={lowStockItems.length > 0 ? 'needs attention' : 'all good'}
        />
      </div>

      {/* Widgets row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <LowStockWidget items={lowStockItems} />
        <RecentOrdersWidget purchaseOrders={purchaseOrders} salesOrders={salesOrders} />
      </div>

      {/* Chart */}
      <StockActivityChart data={activityData} />
    </div>
  )
}
