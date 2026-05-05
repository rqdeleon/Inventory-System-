import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type Trend = 'up' | 'down' | 'neutral'

interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  iconColor?: string
  trend?: Trend
  trendLabel?: string
}

const TREND_ICON: Record<Trend, LucideIcon> = {
  up: TrendingUp,
  down: TrendingDown,
  neutral: Minus,
}

const TREND_COLOR: Record<Trend, string> = {
  up: 'text-emerald-600',
  down: 'text-rose-600',
  neutral: 'text-muted-foreground',
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor = 'text-primary',
  trend,
  trendLabel,
}: KpiCardProps) {
  const TrendIcon = trend ? TREND_ICON[trend] : null

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className={cn('rounded-md bg-muted p-1.5', iconColor)}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-bold tracking-tight">{value}</p>
        {(subtitle || (TrendIcon && trendLabel)) && (
          <div className="mt-1 flex items-center gap-1">
            {TrendIcon && (
              <TrendIcon className={cn('h-3 w-3', TREND_COLOR[trend!])} />
            )}
            <p className={cn('text-xs', trend ? TREND_COLOR[trend] : 'text-muted-foreground')}>
              {trendLabel ?? subtitle}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
