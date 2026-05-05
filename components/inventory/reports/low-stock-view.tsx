'use client'

import { useState } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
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
  ReferenceLine,
} from 'recharts'
import { AlertTriangle, ArrowUpDown, Search } from 'lucide-react'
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

export type LowStockReportRow = {
  item_id: string
  item_name: string
  sku: string
  category_name: string | null
  unit_abbreviation: string | null
  total_available: number
  reorder_point: number
  shortage: number
}

interface Props {
  data: LowStockReportRow[]
}

const columns: ColumnDef<LowStockReportRow>[] = [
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
    accessorKey: 'category_name',
    header: 'Category',
    cell: ({ row }) => row.original.category_name ?? '—',
  },
  {
    accessorKey: 'total_available',
    header: () => <span className="block text-right">Available</span>,
    cell: ({ row }) => (
      <span className="block text-right tabular-nums font-semibold text-destructive">
        {row.original.total_available.toLocaleString()}
        {row.original.unit_abbreviation && (
          <span className="ml-1 text-xs font-normal text-muted-foreground">
            {row.original.unit_abbreviation}
          </span>
        )}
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
    accessorKey: 'shortage',
    header: ({ column }) => (
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-full justify-end"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Shortage
        <ArrowUpDown className="ml-1.5 h-3.5 w-3.5" />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="block text-right tabular-nums font-semibold text-destructive">
        {row.original.shortage.toLocaleString()}
      </span>
    ),
  },
  {
    id: 'fill_rate',
    header: () => <span className="block text-right pr-2">Fill Rate</span>,
    cell: ({ row }) => {
      const pct = row.original.reorder_point > 0
        ? Math.min(100, (row.original.total_available / row.original.reorder_point) * 100)
        : 0
      return (
        <div className="flex items-center justify-end gap-2 pr-2">
          <div className="w-20 h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-destructive"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs tabular-nums text-muted-foreground w-8 text-right">
            {Math.round(pct)}%
          </span>
        </div>
      )
    },
  },
]

export function LowStockView({ data }: Props) {
  const [globalFilter, setGlobalFilter] = useState('')
  const [sorting, setSorting] = useState<SortingState>([{ id: 'shortage', desc: true }])

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  const chartData = [...data]
    .sort((a, b) => b.shortage - a.shortage)
    .slice(0, 15)
    .map((r) => ({ name: r.item_name, available: r.total_available, reorder: r.reorder_point }))

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-1 h-5 w-5 text-destructive shrink-0" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Low Stock Report</h1>
          <p className="text-sm text-muted-foreground">
            {data.length === 0
              ? 'All items are well-stocked — no action needed.'
              : `${data.length} item${data.length === 1 ? '' : 's'} below reorder point`}
          </p>
        </div>
      </div>

      {data.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            All items are above their reorder points. Great job!
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Available vs Reorder Point (worst {Math.min(15, data.length)})</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-35} textAnchor="end" interval={0} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <ReferenceLine y={0} stroke="hsl(var(--border))" />
                  <Bar dataKey="available" name="Available" fill="hsl(0 84% 60%)" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="reorder" name="Reorder Point" fill="hsl(215 20% 65%)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Table */}
          <div className="space-y-3">
            <div className="relative max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search items…"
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
                        No items match your search.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            <p className="text-sm text-muted-foreground">
              {table.getFilteredRowModel().rows.length} item(s) shown
            </p>
          </div>
        </>
      )}
    </div>
  )
}
