import { BadgeDot } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber } from '@/lib/format';

/**
 * Authentic Metronic horizontal summary bar aligned strictly with `DESIGN.md`
 * and `store-inventory/pages/all-stock/total-asset.jsx`.
 */
export function UserAccessSummaryCard({ summary, roles = [], isLoading }) {
  const total = summary?.total || 0;
  const active = summary?.active || 0;
  const inactive = summary?.inactive || 0;
  const withOverrides = summary?.withOverrides || 0;
  const byRole = summary?.byRole || {};
  const activeRate = total > 0 ? Math.round((active / total) * 100) : 0;

  const statusSegments = [
    {
      key: 'active',
      label: 'Aktif',
      total: active,
      badgeColor: 'opacity-100 bg-green-500 size-2',
      barColor: 'bg-green-500',
    },
    {
      key: 'inactive',
      label: 'Nonaktif',
      total: inactive,
      badgeColor: 'opacity-100 bg-destructive size-2',
      barColor: 'bg-destructive',
    },
    {
      key: 'overrides',
      label: 'Override Izin',
      total: withOverrides,
      badgeColor: 'opacity-100 bg-violet-500 size-2',
      barColor: 'bg-violet-500',
    },
  ];

  const barSegments = statusSegments.filter(
    (s) => s.key !== 'overrides' && s.total > 0,
  );

  const roleLegendItems = roles.slice(0, 4).map((role, index) => {
    const colors = [
      'opacity-100 bg-blue-500 size-2',
      'opacity-100 bg-orange-500 size-2',
      'opacity-100 bg-violet-500 size-2',
      'opacity-100 bg-green-500 size-2',
    ];
    return {
      key: role.slug,
      label: role.name,
      total: byRole[role.slug] || 0,
      badgeColor: colors[index % colors.length],
    };
  });

  const legendItems = [
    statusSegments[0],
    statusSegments[1],
    statusSegments[2],
    ...roleLegendItems.slice(0, 2),
  ];

  return (
    <Card>
      <CardContent className="flex flex-col lg:flex-row gap-4 lg:gap-6 p-5 lg:p-7.5">
        <div className="flex flex-col gap-2 shrink-0 min-w-[165px]">
          <span className="text-sm font-normal text-muted-foreground">
            Total Akun Pengguna
          </span>
          {isLoading ? (
            <Skeleton className="h-9 w-24" />
          ) : (
            <span className="text-3xl font-semibold text-foreground tabular-nums tracking-tight">
              {formatNumber(total)}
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
              <Skeleton className="h-6 w-40" />
            ) : (
              <>
                <span className="text-xl font-semibold text-foreground leading-none tabular-nums">
                  {formatNumber(active)}
                </span>
                <span className="text-sm font-medium text-muted-foreground">
                  akun aktif ({activeRate}%)
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 mb-2.5 w-full">
            {barSegments.length > 0 ? (
              barSegments.map((seg) => (
                <div
                  key={seg.key}
                  className={`${seg.barColor} h-2 rounded-xs transition-all`}
                  style={{
                    width: `${Math.max(4, (seg.total / Math.max(1, total)) * 100)}%`,
                  }}
                  title={`${seg.label}: ${seg.total}`}
                />
              ))
            ) : (
              <div className="bg-muted h-2 w-full rounded-xs" />
            )}
          </div>

          <div className="flex items-center flex-wrap gap-x-5 gap-y-2 -mb-1">
            {legendItems.map((item) => (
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
