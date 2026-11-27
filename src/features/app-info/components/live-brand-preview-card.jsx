import { Globe, Moon, Sun } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatDateTime } from '@/lib/format';
import { toAbsoluteUrl } from '@/lib/helpers';
import { ENVIRONMENT_META } from '../schemas/app-info.schema';

function resolveAssetSrc(url, fallback) {
  const target = url || fallback;
  if (!target) return '';
  return target.startsWith('/uploads/') || /^https?:\/\//i.test(target)
    ? target
    : toAbsoluteUrl(target);
}

/**
 * Right-column live preview card modeled after `DESIGN.md` & `account-basic-content.tsx` (`xl:col-span-1`).
 */
export function LiveBrandPreviewCard({ values, profile }) {
  const envMeta = ENVIRONMENT_META[values?.environment_badge || 'production'];
  const lightLogo = resolveAssetSrc(
    values?.logo_light_url,
    '/media/app/default-logo.svg',
  );
  const darkLogo = resolveAssetSrc(
    values?.logo_dark_url,
    '/media/app/default-logo-dark.svg',
  );
  const favicon = resolveAssetSrc(
    values?.favicon_url,
    '/media/app/favicon.ico',
  );

  return (
    <div className="space-y-5">
      <Card className="bg-accent/70 rounded-md shadow-none">
        <CardContent className="p-0 flex flex-col">
          <h3 className="text-sm font-medium text-foreground py-2.5 ps-2">
            Pratinjau Branding Real-Time
          </h3>
          <div className="bg-background rounded-md m-1 mt-0 border border-input p-5 space-y-4">
            {/* Browser Tab Preview */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Tab Browser &amp; Favicon
              </span>
              <div className="flex items-center gap-2 rounded-md border border-border bg-accent/40 px-3 py-2">
                {favicon ? (
                  <img
                    src={favicon}
                    alt="Favicon"
                    className="size-4 object-contain shrink-0"
                  />
                ) : (
                  <Globe className="size-4 text-muted-foreground shrink-0" />
                )}
                <span className="text-xs font-medium text-foreground truncate">
                  Info Aplikasi —{' '}
                  {values?.browser_title || values?.app_name || 'Aplikasi'}
                </span>
              </div>
            </div>

            <Separator />

            {/* Light Sidebar Header Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium flex items-center gap-1">
                  <Sun className="size-3.5" />
                  Sidebar Light
                </span>
                <span>280px</span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-border bg-white px-4 py-3">
                <img
                  src={lightLogo}
                  alt="Logo Light"
                  className="h-[22px] max-w-[160px] object-contain"
                />
                <Badge size="sm" variant={envMeta?.variant || 'success'} appearance="light">
                  v{values?.app_version || '1.3.0'}
                </Badge>
              </div>
            </div>

            {/* Dark Sidebar Header Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium flex items-center gap-1">
                  <Moon className="size-3.5" />
                  Dark Sidebar
                </span>
                <span>{values?.default_sidebar_theme === 'dark' ? 'Default' : 'Opsional'}</span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-zinc-800 bg-zinc-950 px-4 py-3">
                <img
                  src={darkLogo}
                  alt="Logo Dark"
                  className="h-[22px] max-w-[160px] object-contain"
                />
                <span className="text-xs font-medium text-zinc-400 tabular-nums">
                  {values?.app_short_name || 'APP'}
                </span>
              </div>
            </div>

            <Separator />

            {/* Footer Preview */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Footer Aplikasi
              </span>
              <div className="rounded-md border border-border bg-accent/30 px-3 py-2.5 space-y-1">
                <p className="text-xs text-foreground">
                  {new Date().getFullYear()} &copy;{' '}
                  <span className="font-medium">
                    {values?.footer_copyright_owner ||
                      values?.organization_name ||
                      '-'}
                  </span>{' '}
                  • v{values?.app_version || '1.3.0'}
                </p>
                {values?.footer_note && (
                  <p className="text-xs text-muted-foreground">
                    {values.footer_note}
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metadata Status Card */}
      <Card className="bg-accent/70 rounded-md shadow-none">
        <CardContent className="p-0 flex flex-col">
          <h3 className="text-sm font-medium text-foreground py-2.5 ps-2">
            Ringkasan Konfigurasi
          </h3>
          <div className="bg-background rounded-md m-1 mt-0 border border-input p-5 space-y-3">
            {[
              { label: 'Akronim', value: values?.app_short_name || '-' },
              {
                label: 'Lingkungan',
                value: (
                  <Badge
                    size="sm"
                    variant={envMeta?.variant || 'success'}
                    appearance="light"
                  >
                    {envMeta?.label || values?.environment_badge}
                  </Badge>
                ),
              },
              { label: 'Zona Waktu', value: values?.timezone || '-' },
              {
                label: 'Registrasi Mandiri',
                value: values?.allow_self_registration ? 'Dibuka' : 'Ditutup',
              },
              {
                label: 'Mode Pemeliharaan',
                value: values?.maintenance_mode ? 'Aktif' : 'Nonaktif',
              },
              {
                label: 'Diperbarui Oleh',
                value: profile?.updated_by_name || 'Sistem',
              },
              {
                label: 'Pembaruan Terakhir',
                value: profile?.updated_at
                  ? formatDateTime(profile.updated_at)
                  : '-',
              },
            ].map((row, idx, arr) => (
              <div key={row.label}>
                <div className="flex items-center justify-between gap-2 text-2sm">
                  <span className="text-secondary-foreground shrink-0">
                    {row.label}
                  </span>
                  <span className="font-medium text-foreground text-right truncate">
                    {row.value}
                  </span>
                </div>
                {idx < arr.length - 1 && <Separator className="mt-3" />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
