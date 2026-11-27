import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export function StatCard({
  label,
  value,
  trend,
  trendDirection = 'up',
  helperText,
  icon: Icon,
  className,
}) {
  const isUp = trendDirection === 'up';

  return (
    <Card className={cn('h-full', className)}>
      <CardContent className="flex flex-col justify-between gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            {label}
          </span>
          {Icon && (
            <div className="flex items-center justify-center size-9 rounded-lg bg-accent/60 text-muted-foreground">
              <Icon className="size-4.5" />
            </div>
          )}
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-2xl font-semibold text-foreground">
            {value}
          </span>
          {trend !== undefined && (
            <Badge
              size="sm"
              variant={isUp ? 'success' : 'destructive'}
              appearance="light"
            >
              {isUp ? (
                <TrendingUp className="size-3" />
              ) : (
                <TrendingDown className="size-3" />
              )}
              {trend}
            </Badge>
          )}
        </div>
        {helperText && (
          <span className="text-xs text-muted-foreground">{helperText}</span>
        )}
      </CardContent>
    </Card>
  );
}
