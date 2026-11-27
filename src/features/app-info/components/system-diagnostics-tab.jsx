import { useState } from 'react';
import {
  Download,
  LoaderCircleIcon,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Can, ConfirmDialog } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateTime, formatNumber } from '@/lib/format';
import { useClearCacheMutation } from '../hooks/use-app-info';
import { SettingsSectionCard } from './settings-section-card';

const FRONTEND_STACK = [
  { label: 'Frontend Framework', value: 'React 19 + Vite 8' },
  { label: 'Design System & CSS', value: 'Metronic 9.5.0 + Tailwind CSS v4' },
  { label: 'State & Validasi', value: 'TanStack Query v5 + React Hook Form + Zod' },
];

const DB_COUNT_ROWS = [
  { key: 'org_units', label: 'Unit Organisasi / OPD' },
  { key: 'users', label: 'Total Akun Pengguna (Users)' },
  { key: 'active_users', label: 'Pengguna Aktif' },
  { key: 'roles', label: 'Role RBAC' },
  { key: 'permissions', label: 'Izin Granular (Permissions)' },
  { key: 'simpeg_employees', label: 'Master Pegawai (SIMPEG)' },
  { key: 'enterprise_documents', label: 'Dokumen Instansi & Persetujuan' },
  { key: 'audit_logs', label: 'Catatan Audit Log Aktivitas' },
  { key: 'app_releases', label: 'Riwayat Rilis Aplikasi' },
];

function StatusPill({ ok, trueText = 'Aktif', falseText = 'Bermasalah' }) {
  return (
    <Badge size="sm" variant={ok ? 'success' : 'destructive'} appearance="light">
      {ok ? trueText : falseText}
    </Badge>
  );
}

export function SystemDiagnosticsTab({
  diagnostics,
  isLoading,
  isFetching,
  onRefetch,
  onExportJson,
}) {
  const [confirmCacheOpen, setConfirmCacheOpen] = useState(false);
  const clearCacheMutation = useClearCacheMutation();

  const runtime = diagnostics?.runtime || {};
  const database = diagnostics?.database || {};
  const counts = diagnostics?.counts || {};

  const backendRows = [
    { label: 'Runtime PHP', value: runtime.php_version ? `PHP ${runtime.php_version}` : '-' },
    { label: 'Framework Backend', value: runtime.laravel_version ? `Laravel ${runtime.laravel_version}` : '-' },
    { label: 'Environment Server', value: runtime.app_env || '-' },
    {
      label: 'Mode Debug Server',
      value: (
        <Badge
          size="sm"
          variant={runtime.app_debug ? 'warning' : 'success'}
          appearance="light"
        >
          {runtime.app_debug ? 'Debug Aktif' : 'Nonaktif (Aman)'}
        </Badge>
      ),
    },
    { label: 'Zona Waktu Server', value: runtime.app_timezone || '-' },
    { label: 'Cache Store & Queue', value: `${runtime.cache_store || '-'} / ${runtime.queue_connection || '-'}` },
    {
      label: 'Koneksi Basis Data',
      value: (
        <div className="flex items-center justify-end gap-2">
          <span className="text-xs text-muted-foreground">
            {database.version || database.driver || '-'}
          </span>
          <StatusPill
            ok={Boolean(database.connected)}
            trueText="Terhubung"
            falseText="Terputus"
          />
        </div>
      ),
    },
    {
      label: 'Izin Tulis Direktori Storage',
      value: (
        <StatusPill
          ok={Boolean(runtime.storage_writable)}
          trueText="Writable"
          falseText="Read-only"
        />
      ),
    },
    {
      label: 'Izin Tulis Direktori Uploads Branding',
      value: (
        <StatusPill
          ok={Boolean(runtime.uploads_writable)}
          trueText="Writable"
          falseText="Read-only"
        />
      ),
    },
    {
      label: 'Waktu Server Terakhir',
      value: runtime.server_time ? formatDateTime(runtime.server_time) : '-',
    },
  ];

  const handleConfirmClearCache = async () => {
    try {
      await clearCacheMutation.mutateAsync();
      setConfirmCacheOpen(false);
      onRefetch?.();
    } catch {
      // handled by mutation toast
    }
  };

  return (
    <div className="space-y-5">
      {/* Card 1: Runtime Stack & Infrastruktur */}
      <SettingsSectionCard
        title="Runtime Stack & Infrastruktur Server"
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isFetching}
            onClick={() => onRefetch?.()}
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`}
            />
            Muat Ulang
          </Button>
        }
      >
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {[...FRONTEND_STACK, ...backendRows].map((row, idx, arr) => (
              <div key={row.label}>
                <div className="flex items-center justify-between gap-4 text-2sm">
                  <span className="text-secondary-foreground shrink-0">
                    {row.label}
                  </span>
                  <div className="font-medium text-foreground text-right min-w-0">
                    {row.value}
                  </div>
                </div>
                {idx < arr.length - 1 && <Separator className="mt-3" />}
              </div>
            ))}
          </div>
        )}
      </SettingsSectionCard>

      {/* Card 2: Statistik Basis Data Live */}
      <SettingsSectionCard title="Statistik Basis Data Enterprise (Live)">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {DB_COUNT_ROWS.map((row, idx, arr) => (
              <div key={row.key}>
                <div className="flex items-center justify-between gap-4 text-2sm">
                  <span className="text-secondary-foreground">{row.label}</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatNumber(counts[row.key] ?? 0)}
                  </span>
                </div>
                {idx < arr.length - 1 && <Separator className="mt-3" />}
              </div>
            ))}
          </div>
        )}
      </SettingsSectionCard>

      {/* Card 3: Utilitas Pemeliharaan & Snapshot */}
      <SettingsSectionCard title="Utilitas Pemeliharaan & Snapshot">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-2sm font-medium text-foreground">
              Ekspor Snapshot Info &amp; Diagnostik (JSON)
            </p>
            <p className="text-xs text-muted-foreground">
              Unduh salinan konfigurasi aplikasi dan status diagnostik server
              untuk keperluan dokumentasi atau eskalasi tim TI.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="shrink-0"
            onClick={onExportJson}
          >
            <Download className="size-3.5" />
            Ekspor Snapshot JSON
          </Button>
        </div>

        <Can permission="settings.app.manage">
          <Separator />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-2sm font-medium text-foreground">
                Bersihkan Cache Aplikasi Laravel
              </p>
              <p className="text-xs text-muted-foreground">
                Menjalankan <code className="text-xs">cache:clear</code> di
                server dan menyegarkan cache profil aplikasi. Aksi ini tercatat
                di Audit Log.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="shrink-0 text-destructive border-destructive/30 hover:bg-destructive/5"
              disabled={clearCacheMutation.isPending}
              onClick={() => setConfirmCacheOpen(true)}
            >
              {clearCacheMutation.isPending ? (
                <LoaderCircleIcon className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              Bersihkan Cache
            </Button>
          </div>
        </Can>
      </SettingsSectionCard>

      <ConfirmDialog
        open={confirmCacheOpen}
        onOpenChange={setConfirmCacheOpen}
        title="Bersihkan Cache Aplikasi?"
        description="Seluruh cache runtime Laravel (termasuk cache profil branding) akan dikosongkan dan dimuat ulang dari basis data."
        confirmLabel="Ya, Bersihkan Cache"
        cancelLabel="Batal"
        loading={clearCacheMutation.isPending}
        onConfirm={handleConfirmClearCache}
      />
    </div>
  );
}
