'use client'

import { useState } from 'react'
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
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { Search, ArrowUpDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export type StockSummaryRow = {
  item_id: string
  item_name: string
  sku: string
  category_name: string | null
  unit_abbreviation: string | null
  warehouse_name: string
  quantity_on_hand: number
  quantity_reserved: number
  quantity_available: number
  reorder_point: number
  is_low_stock: boolean
}

interface Props {
  data: StockSummaryRow[]
}

const columns: ColumnDef<StockSummaryRow>[] = [
  {
    accessorKey: 'item_name',
    header: ({ column }) => (
      <Button
        variant="ghost"
        size="sm"
        className="-ml-3 h-8"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Item
        <ArrowUpDown className="ml-1.5 h-3.5 w-3.5" />
      </Button>
    ),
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
    accessorKey: 'category_name',
    header: 'Category',
    cell: ({ row }) => row.original.category_name ?? '—',
  },
  {
    accessorKey: 'quantity_on_hand',
    header: () => <span className="block text-right">On Hand</span>,
    cell: ({ row }) => (
      <span className="block text-right tabular-nums">
        {row.original.quantity_on_hand.toLocaleString()}
        {row.original.unit_abbreviation && (
          <span className="ml-1 text-xs text-muted-foreground">{row.original.unit_abbreviation}</span>
        )}
      </span>
    ),
  },
  {
    accessorKey: 'quantity_reserved',
    header: () => <span className="block text-right">Reserved</span>,
    cell: ({ row }) => (
      <span className="block text-right tabular-nums text-muted-foreground">
        {row.original.quantity_reserved.toLocaleString()}
      </span>
    ),
  },
  {
    accessorKey: 'quantity_available',
    header: () => <span className="block text-right">Available</span>,
    cell: ({ row }) => (
      <span
        className={`block text-right tabular-nums font-semibold ${
          row.original.is_low_stock ? 'text-destructive' : 'text-green-600'
        }`}
      >
        {row.original.quantity_available.toLocaleString()}
      </span>
    ),
  },
  {
    accessorKey: 'reorder_point',
    header: () => <span className="block text-right">Reorder Pt.</span>,
    cell: ({ row }) => (
      <span className="block text-right tabular-nums text-muted-foreground">
        {row.original.reorder_point.toLocaleString()}
      </span>
    ),
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) =>
      row.original.is_low_stock ? (
        <Badge variant="outline" className="border-destructive/40 text-destructive bg-destructive/10 text-xs">
          Low Stock
        </Badge>
      ) : (
        <Badge variant="outline" className="border-green-400/40 text-green-600 bg-green-50 dark:bg-green-950/30 text-xs">
          OK
        </Badge>
      ),
  },
]

export function StockSummaryView({ data }: Props) {
  const [globalFilter, setGlobalFilter] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])

  const table = useReactTable({
    data,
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

  // Chart: top 15 items by quantity_available (sum across warehouses)
  const itemTotals = Object.values(
    data.reduce<Record<string, { name: string; available: number; reorder: number }>>((acc, row) => {
      if (!acc[row.item_id]) {
        acc[row.item_id] = { name: row.item_name, available: 0, reorder: row.reorder_point }
      }
      acc[row.item_id].available += row.quantity_available
      return acc
    }, {})
  )
    .sort((a, b) => b.available - a.available)
    .slice(0, 15)

  const lowStockCount = data.filter((r) => r.is_low_stock).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Stock Summary</h1>
        <p className="text-sm text-muted-foreground">
          Current stock levels across all items and warehouses
        </p>
      </div>

      {/* Summary badges */}
      <div className="flex gap-3 flex-wrap">
        <div className="rounded-lg border border-border bg-card px-4 py-2 text-sm">
          <span className="text-muted-foreground">Total rows</span>
          <span className="ml-2 font-semibold tabular-nums">{data.length}</span>
        </div>
        <div className="rounded-lg border border-border bg-card px-4 py-2 text-sm">
          <span className="text-muted-foreground">Low stock</span>
          <span className={`ml-2 font-semibold tabular-nums ${lowStockCount > 0 ? 'text-destructive' : 'text-green-600'}`}>
            {lowStockCount}
          </span>
        </div>
      </div>

      {/* Chart */}
      {itemTotals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Items — Available vs Reorder Point</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={itemTotals} margin={{ top: 4, right: 8, left: 0, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Bar dataKey="available" name="Available" fill="hsl(142 76% 36%)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="reorder" name="Reorder Point" fill="hsl(0 84% 60%)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      <div className="space-y-3">
        <div className="relative max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search items or warehouses…"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="pl-8 h-8"
          />
        </div>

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
                  <TableRow key={row.id} className={row.original.is_low_stock ? 'bg-destructive/5' : ''}>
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
                    No stock data found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{table.getFilteredRowModel().rows.length} row(s)</span>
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
