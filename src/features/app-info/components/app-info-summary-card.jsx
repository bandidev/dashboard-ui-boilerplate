import { Badge, BadgeDot } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/format';
import { ENVIRONMENT_META, MODULE_REGISTRY } from '../schemas/app-info.schema';

/**
 * Modeled verbatim after `store-inventory/pages/all-stock/total-asset.jsx` & `DESIGN.md §3.2`.
 */
export function AppInfoSummaryCard({ profile, diagnostics, isLoading }) {
  const flags = profile?.feature_flags || {};
  const totalModules = MODULE_REGISTRY.length;
  const activeModules = MODULE_REGISTRY.filter((m) => Boolean(flags[m.key])).length;
  const upcomingModules = Math.max(0, totalModules - activeModules);
  const envMeta = ENVIRONMENT_META[profile?.environment_badge || 'production'];
  const dbConnected = diagnostics?.database?.connected ?? true;
  const releaseCount = profile?.releases?.length ?? 0;

  return (
    <Card>
      <CardContent className="flex flex-col lg:flex-row gap-4 lg:gap-6 p-5 lg:p-7.5">
        <div className="flex flex-col gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-normal text-muted-foreground">
              Versi Aplikasi Aktif
            </span>
            {!isLoading && (
              <Badge
                size="sm"
                variant={envMeta?.variant || 'success'}
                appearance="light"
              >
                {envMeta?.label || profile?.environment_badge}
              </Badge>
            )}
          </div>
          {isLoading ? (
            <Skeleton className="h-9 w-40" />
          ) : (
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold text-foreground tabular-nums tracking-tight">
                v{profile?.app_version || '1.3.0'}
              </span>
              {profile?.build_number && (
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  Build {profile.build_number}
                </span>
              )}
            </div>
          )}
        </div>

        <Separator
          className="hidden lg:block mx-5 h-auto"
          orientation="vertical"
        />

        <div className="flex flex-col gap-2 w-full min-w-0">
          <div className="flex items-center gap-2 mb-2 -mt-1 flex-wrap">
            {isLoading ? (
              <Skeleton className="h-6 w-48" />
            ) : (
              <>
                <span className="text-xl font-semibold text-foreground leading-none tabular-nums">
                  {activeModules}/{totalModules}
                </span>
                <span className="text-sm font-medium text-muted-foreground">
                  modul enterprise aktif • Rilis{' '}
                  {profile?.release_date
                    ? formatDate(profile.release_date)
                    : '-'}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 mb-2.5 w-full">
            <div
              className="bg-green-500 h-2 rounded-xs transition-all"
              style={{
                width: `${Math.max(10, (activeModules / Math.max(1, totalModules)) * 100)}%`,
              }}
              title={`Modul Aktif: ${activeModules}`}
            />
            {upcomingModules > 0 && (
              <div
                className="bg-zinc-300 dark:bg-zinc-600 h-2 rounded-xs transition-all"
                style={{
                  width: `${Math.max(10, (upcomingModules / Math.max(1, totalModules)) * 100)}%`,
                }}
                title={`Tahap Berikutnya: ${upcomingModules}`}
              />
            )}
          </div>

          <div className="flex items-center flex-wrap gap-x-5 gap-y-2 -mb-1">
            <div className="flex items-center gap-1.5">
              <BadgeDot className="opacity-100 bg-green-500 size-2" />
              <span className="text-sm font-normal text-secondary-foreground">
                Modul Aktif:
                <span className="text-sm font-semibold text-foreground ms-1 tabular-nums">
                  {activeModules}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <BadgeDot className="opacity-100 bg-zinc-400 size-2" />
              <span className="text-sm font-normal text-secondary-foreground">
                Tahap Berikutnya:
                <span className="text-sm font-semibold text-foreground ms-1 tabular-nums">
                  {upcomingModules}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <BadgeDot className="opacity-100 bg-blue-500 size-2" />
              <span className="text-sm font-normal text-secondary-foreground">
                Riwayat Rilis:
                <span className="text-sm font-semibold text-foreground ms-1 tabular-nums">
                  {releaseCount}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <BadgeDot
                className={`opacity-100 size-2 ${
                  profile?.maintenance_mode
                    ? 'bg-yellow-500'
                    : dbConnected
                      ? 'bg-green-500'
                      : 'bg-destructive'
                }`}
              />
              <span className="text-sm font-normal text-secondary-foreground">
                Status Layanan:
                <span className="text-sm font-semibold text-foreground ms-1">
                  {profile?.maintenance_mode
                    ? 'Pemeliharaan'
                    : dbConnected
                      ? 'Online Normal'
                      : 'Terputus'}
                </span>
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
