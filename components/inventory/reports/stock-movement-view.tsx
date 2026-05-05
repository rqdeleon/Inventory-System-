'use client'

import { useState, useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Search, ArrowUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export type MovementRow = {
  id: string
  item_name: string
  sku: string
  warehouse_name: string
  transaction_type: string
  reference_number: string | null
  quantity_change: number
  quantity_after: number
  created_at: string
}

const TX_LABEL: Record<string, string> = {
  purchase_receipt: 'Purchase Receipt',
  purchase_return: 'Purchase Return',
  sale_fulfillment: 'Sale Fulfillment',
  sale_return: 'Sale Return',
  stock_adjustment: 'Stock Adjustment',
  opening_stock: 'Opening Stock',
}

const TX_COLOR: Record<string, string> = {
  purchase_receipt: 'text-green-600',
  purchase_return: 'text-orange-600',
  sale_fulfillment: 'text-blue-600',
  sale_return: 'text-violet-600',
  stock_adjustment: 'text-amber-600',
  opening_stock: 'text-muted-foreground',
}

interface Props {
  data: MovementRow[]
}

const columns: ColumnDef<MovementRow>[] = [
  {
    accessorKey: 'created_at',
    header: ({ column }) => (
      <Button
        variant="ghost"
        size="sm"
        className="-ml-3 h-8"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Date
        <ArrowUpDown className="ml-1.5 h-3.5 w-3.5" />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground tabular-nums">
        {new Date(row.original.created_at).toLocaleString()}
      </span>
    ),
  },
  {
    accessorKey: 'item_name',
    header: 'Item',
    cell: ({ row }) => (
      <div>
        <div className="font-medium">{row.original.item_name}</div>
        <div className="text-xs text-muted-foreground font-mono">{row.original.sku}</div>
      </div>
    ),
  },
  {
    accessorKey: 'warehouse_name',
    header: 'Warehouse',
  },
  {
    accessorKey: 'transaction_type',
    header: 'Type',
    cell: ({ row }) => (
      <span className={`text-sm font-medium ${TX_COLOR[row.original.transaction_type] ?? ''}`}>
        {TX_LABEL[row.original.transaction_type] ?? row.original.transaction_type}
      </span>
    ),
  },
  {
    accessorKey: 'reference_number',
    header: 'Reference',
    cell: ({ row }) => (
      <span className="font-mono text-xs">{row.original.reference_number ?? '—'}</span>
    ),
  },
  {
    accessorKey: 'quantity_change',
    header: () => <span className="block text-right">Change</span>,
    cell: ({ row }) => {
      const q = row.original.quantity_change
      return (
        <span
          className={`block text-right tabular-nums font-semibold ${
            q > 0 ? 'text-green-600' : 'text-destructive'
          }`}
        >
          {q > 0 ? '+' : ''}
          {q.toLocaleString()}
        </span>
      )
    },
  },
  {
    accessorKey: 'quantity_after',
    header: () => <span className="block text-right">Balance</span>,
    cell: ({ row }) => (
      <span className="block text-right tabular-nums text-muted-foreground">
        {Number(row.original.quantity_after).toLocaleString()}
      </span>
    ),
  },
]

export function StockMovementView({ data }: Props) {
  const [globalFilter, setGlobalFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [sorting, setSorting] = useState<SortingState>([{ id: 'created_at', desc: true }])

  const filtered = useMemo(
    () => (typeFilter === 'all' ? data : data.filter((r) => r.transaction_type === typeFilter)),
    [data, typeFilter]
  )

  const table = useReactTable({
    data: filtered,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 25 } },
  })

  // Chart: daily net quantity change
  const chartData = useMemo(() => {
    const byDay: Record<string, number> = {}
    filtered.forEach((r) => {
      const day = r.created_at.slice(0, 10)
      byDay[day] = (byDay[day] ?? 0) + r.quantity_change
    })
    return Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, net]) => ({
        day: new Date(day + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        net,
      }))
  }, [filtered])

  const txTypes = Array.from(new Set(data.map((r) => r.transaction_type)))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Stock Movement</h1>
        <p className="text-sm text-muted-foreground">Transaction ledger for the last 30 days</p>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Net Quantity Change by Day</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="netGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(142 76% 36%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(142 76% 36%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="net"
                  name="Net Change"
                  stroke="hsl(142 76% 36%)"
                  fill="url(#netGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search items, references…"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="pl-8 h-8"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="h-8 w-52">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {txTypes.map((t) => (
              <SelectItem key={t} value={t}>
                {TX_LABEL[t] ?? t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="space-y-3">
        <div className="rounded-md border border-border">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id}>
                  {hg.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="text-center py-8 text-muted-foreground">
                    No transactions found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{table.getFilteredRowModel().rows.length} transaction(s)</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
              Previous
            </Button>
            <span>Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}</span>
            <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
