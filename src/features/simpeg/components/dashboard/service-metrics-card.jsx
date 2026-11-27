import { CheckCircle, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/**
 * Modeled verbatim after `store-inventory/pages/dashboard/components/sales-activity.jsx`.
 */
export function ServiceMetricsCard({
  totals,
  serviceMetrics,
  isLoading,
  onSelectEmployee,
}) {
  const completeness = serviceMetrics?.completeness_rate ?? 0;
  const linkedRate = serviceMetrics?.linked_account_rate ?? 0;
  const transitionCandidates = serviceMetrics?.transition_candidates ?? 0;
  const totalCareers = serviceMetrics?.total_careers_recorded ?? 0;
  const activities = serviceMetrics?.recent_activities || [];

  const kpis = [
    {
      label: 'Akun Tersinkron',
      value: `${linkedRate}%`,
      sub: `${totals?.linked_accounts ?? 0}/${totals?.total ?? 0}`,
    },
    {
      label: 'Kandidat PPPK',
      value: transitionCandidates,
      sub: 'Dari PW',
    },
    {
      label: 'Riwayat SK',
      value: totalCareers,
      sub: 'Tercatat',
    },
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Indikator Layanan BKPSDM</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div>
          <div className="font-medium text-sm mb-2.5 text-muted-foreground">
            Kualitas Data &amp; Sinkronisasi Akun
          </div>
          {isLoading ? (
            <div className="grid grid-cols-3 gap-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {kpis.map((item) => (
                <div
                  className="flex flex-col items-start justify-start"
                  key={item.label}
                >
                  <div className="text-xl font-bold text-foreground tabular-nums">
                    {item.value}
                  </div>
                  <div className="text-xs text-muted-foreground font-medium mb-1">
                    {item.label}
                  </div>
                  <span className="flex items-center gap-0.5 text-xs font-semibold text-green-500">
                    <TrendingUp className="w-3 h-3" />
                    {item.sub}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <Separator />

        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-sm font-medium text-foreground">
              Kelengkapan Berkas Profil 360°
            </span>
            <span className="text-xs font-semibold text-foreground tabular-nums">
              {completeness}%
            </span>
          </div>
          <Progress
            value={completeness}
            className="bg-muted"
            indicatorClassName="bg-blue-500"
          />
        </div>

        <Separator />

        <div>
          <div className="font-medium text-sm text-foreground mb-2.5">
            Aktivitas SK &amp; Mutasi Terakhir
          </div>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
            </div>
          ) : activities.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada aktivitas SK tercatat.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {activities.slice(0, 3).map((act) => (
                <li
                  key={act.id}
                  className="flex items-center justify-between gap-2.5 text-sm"
                >
                  <button
                    type="button"
                    onClick={() => onSelectEmployee?.(act.employee_id)}
                    className="flex items-center gap-2 min-w-0 text-left hover:text-primary"
                  >
                    <CheckCircle
                      className={cn(
                        'w-3.5 h-3.5 shrink-0',
                        act.type === 'transisi_kategori'
                          ? 'text-blue-500'
                          : 'text-green-500',
                      )}
                    />
                    <span className="text-xs text-foreground truncate">
                      {act.text}
                    </span>
                  </button>
                  <Badge variant="secondary" size="sm" className="shrink-0">
                    {act.date}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
