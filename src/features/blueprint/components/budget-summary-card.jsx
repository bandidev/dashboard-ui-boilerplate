import { BadgeDot } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatNumber } from '@/lib/format';

/**
 * Authentic Metronic horizontal summary bar modeled directly after
 * `store-inventory/pages/all-stock/total-asset.jsx`.
 */
export function BudgetSummaryCard({ summary, fiscalYear, isLoading }) {
  const byStatus = summary?.byStatus || {};
  const totalCount = summary?.totalCount || 0;
  const totalAmount = summary?.totalAmount || 0;

  const segments = [
    {
      key: 'approved',
      label: 'Disetujui',
      total: byStatus.approved || 0,
      badgeColor: 'opacity-100 bg-green-500 size-2',
      barColor: 'bg-green-500',
    },
    {
      key: 'verified',
      label: 'Terverifikasi',
      total: byStatus.verified || 0,
      badgeColor: 'opacity-100 bg-blue-500 size-2',
      barColor: 'bg-blue-500',
    },
    {
      key: 'submitted',
      label: 'Diajukan',
      total: byStatus.submitted || 0,
      badgeColor: 'opacity-100 bg-yellow-500 size-2',
      barColor: 'bg-yellow-500',
    },
    {
      key: 'draft',
      label: 'Draft',
      total: byStatus.draft || 0,
      badgeColor: 'opacity-100 bg-zinc-400 size-2',
      barColor: 'bg-zinc-300 dark:bg-zinc-600',
    },
    {
      key: 'rejected',
      label: 'Ditolak',
      total: byStatus.rejected || 0,
      badgeColor: 'opacity-100 bg-destructive size-2',
      barColor: 'bg-destructive',
    },
  ];

  const nonZeroSegments = segments.filter((s) => s.total > 0);

  return (
    <Card>
      <CardContent className="flex flex-col lg:flex-row gap-4 lg:gap-6 p-5 lg:p-7.5">
        <div className="flex flex-col gap-2 shrink-0">
          <span className="text-sm font-normal text-muted-foreground">
            Total Nilai Anggaran (TA {fiscalYear})
          </span>
          {isLoading ? (
            <Skeleton className="h-9 w-56" />
          ) : (
            <span className="text-3xl font-semibold text-foreground tabular-nums tracking-tight">
              {formatCurrency(totalAmount)}
            </span>
          )}
        </div>

        <Separator
          className="hidden lg:block mx-5 h-auto"
          orientation="vertical"
        />

        <div className="flex flex-col gap-2 w-full min-w-0">
          <div className="flex items-center gap-2 mb-2 -mt-1">
            {isLoading ? (
              <Skeleton className="h-6 w-28" />
            ) : (
              <>
                <span className="text-xl font-semibold text-foreground leading-none tabular-nums">
                  {formatNumber(totalCount)}
                </span>
                <span className="text-sm font-medium text-muted-foreground">
                  dokumen terdaftar
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 mb-2.5 w-full">
            {nonZeroSegments.length > 0 ? (
              nonZeroSegments.map((seg) => (
                <div
                  key={seg.key}
                  className={`${seg.barColor} h-2 rounded-xs transition-all`}
                  style={{
                    width: `${Math.max(4, (seg.total / Math.max(1, totalCount)) * 100)}%`,
                  }}
                  title={`${seg.label}: ${seg.total}`}
                />
              ))
            ) : (
              <div className="bg-muted h-2 w-full rounded-xs" />
            )}
          </div>

          <div className="flex items-center flex-wrap gap-x-5 gap-y-2 -mb-1">
            {segments.map((item) => (
              <div key={item.key} className="flex items-center gap-1.5">
                <BadgeDot className={item.badgeColor} />
                <span className="text-sm font-normal text-secondary-foreground">
                  {item.label}:
                  <span className="text-sm font-semibold text-foreground ms-1 tabular-nums">
                    {item.total}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
