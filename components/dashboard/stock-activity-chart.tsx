'use client'

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export type ActivityDay = {
  day: string       // e.g. "Mon", "Tue"
  received: number  // units received via purchase orders
  fulfilled: number // units fulfilled via sales orders
}

interface StockActivityChartProps {
  data: ActivityDay[]
}

const chartConfig: ChartConfig = {
  received:  { label: 'Received',  color: 'var(--color-chart-1)' },
  fulfilled: { label: 'Fulfilled', color: 'var(--color-chart-2)' },
}

export function StockActivityChart({ data }: StockActivityChartProps) {
  const isEmpty = data.every((d) => d.received === 0 && d.fulfilled === 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Stock Activity</CardTitle>
        <CardDescription className="text-xs">Units received vs fulfilled — last 7 days</CardDescription>
      </CardHeader>
      <CardContent>
        {isEmpty ? (
          <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
            No stock movements in the last 7 days
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-48 w-full">
            <BarChart data={data} barCategoryGap="30%">
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
                width={28}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="received"  fill="var(--color-received)"  radius={[3, 3, 0, 0]} />
              <Bar dataKey="fulfilled" fill="var(--color-fulfilled)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
