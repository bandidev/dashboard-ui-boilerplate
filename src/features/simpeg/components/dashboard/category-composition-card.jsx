import { Link } from 'react-router-dom';
import { BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/format';
import { EMPLOYEE_CATEGORY_OPTIONS } from '../../schemas/simpeg.schema';

/**
 * Modeled verbatim after `store-inventory/pages/dashboard/components/inventory.jsx`.
 */
export function CategoryCompositionCard({
  totals,
  priorityDue = [],
  isLoading,
  onSelectEmployee,
}) {
  const total = totals?.total || 0;
  const monthlyRemuneration = totals?.monthly_remuneration || 0;

  const segments = EMPLOYEE_CATEGORY_OPTIONS.map((opt) => ({
    ...opt,
    count: totals?.[opt.value] || 0,
  }));

  const nonZero = segments.filter((s) => s.count > 0);
  const topAlerts = priorityDue.slice(0, 3);

  return (
    <Card className="h-full">
      <CardHeader className="lg:px-7.5">
        <CardTitle>Komposisi 4 Kategori</CardTitle>
        <Button mode="link" underline="solid" asChild>
          <Link to="/simpeg/employees">Direktori</Link>
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col justify-between gap-2 p-5 lg:p-7.5">
        <div>
          <div className="flex flex-col gap-0.5 mb-2">
            <span className="text-sm font-normal text-muted-foreground">
              Total Belanja Remunerasi / Bulan
            </span>
            {isLoading ? (
              <Skeleton className="h-9 w-44" />
            ) : (
              <span className="text-3xl font-semibold text-foreground tabular-nums">
                {formatCurrency(monthlyRemuneration, { compact: true })}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 mb-2.5 w-full">
            {nonZero.length > 0 ? (
              nonZero.map((seg) => (
                <div
                  key={seg.value}
                  className={`${seg.barColor} h-2 rounded-xs transition-all`}
                  style={{
                    width: `${Math.max(8, (seg.count / Math.max(1, total)) * 100)}%`,
                  }}
                  title={`${seg.shortLabel}: ${seg.count}`}
                />
              ))
            ) : (
              <div className="bg-muted h-2 w-full rounded-xs" />
            )}
          </div>

          <div className="flex items-center flex-wrap gap-x-4 gap-y-1.5 mb-3.5">
            {segments.map((item) => (
              <div key={item.value} className="flex items-center gap-1.5">
                <BadgeDot className={item.dotColor} />
                <span className="text-sm font-normal text-secondary-foreground">
                  {item.shortLabel}:
                  <span className="text-sm font-semibold text-foreground ms-1 tabular-nums">
                    {item.count}
                  </span>
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between mb-1">
            <span className="text-foreground font-medium text-sm">
              Jatuh Tempo Terdekat ({priorityDue.length})
            </span>
            <Button mode="link" underline="solid" asChild>
              <Link to="/simpeg/employees">Kelola</Link>
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {isLoading ? (
            <>
              <Skeleton className="h-9 w-full rounded-md" />
              <Skeleton className="h-9 w-full rounded-md" />
              <Skeleton className="h-9 w-full rounded-md" />
            </>
          ) : topAlerts.length === 0 ? (
            <div className="bg-accent/50 rounded-md px-4 py-2.5 text-sm text-muted-foreground">
              Tidak ada kontrak / KGB jatuh tempo dalam 90 hari.
            </div>
          ) : (
            topAlerts.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between bg-accent/50 rounded-md px-4 py-2 text-sm gap-2"
              >
                <span className="text-foreground font-normal truncate">
                  {row.employee_name}
                </span>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-foreground font-normal text-xs tabular-nums">
                    {row.due_type === 'kontrak'
                      ? 'Kontrak'
                      : row.due_type === 'kgb'
                        ? 'KGB'
                        : row.due_type === 'pensiun'
                          ? 'BUP'
                          : 'STR'}{' '}
                    {row.days_remaining < 0
                      ? `-${Math.abs(row.days_remaining)}h`
                      : `${row.days_remaining}h`}
                  </span>
                  <Separator className="bg-border h-3" orientation="vertical" />
                  <button
                    type="button"
                    onClick={() => onSelectEmployee?.(row.employee_id)}
                    className="text-foreground hover:text-primary hover:underline hover:underline-offset-2 text-xs font-medium"
                  >
                    Tinjau
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
