import { useMemo } from 'react';
import { AlertTriangle, Info, Megaphone } from 'lucide-react';
import { WorkspaceContextSwitcher } from '@/components/common';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import {
  ENTERPRISE_APP_CONFIG,
  ENTERPRISE_NAVIGATION,
} from '@/config/enterprise-navigation';
import { useAppInfo } from '@/providers/app-info-provider';
import { AppLayout } from './app-layout';

export default function EnterpriseAppShell() {
  const { appInfo } = useAppInfo();

  const liveConfig = useMemo(() => {
    const versionSuffix = appInfo.app_version ? `v${appInfo.app_version}` : '';
    const copyrightOwner = [
      appInfo.footer_copyright_owner || appInfo.organization_name,
      versionSuffix,
    ]
      .filter(Boolean)
      .join(' • ');

    return {
      ...ENTERPRISE_APP_CONFIG,
      name: appInfo.browser_title || appInfo.app_name,
      shortName: appInfo.app_short_name || ENTERPRISE_APP_CONFIG.shortName,
      logo: {
        light: appInfo.logo_light_url || ENTERPRISE_APP_CONFIG.logo.light,
        dark: appInfo.logo_dark_url || ENTERPRISE_APP_CONFIG.logo.dark,
        mini: appInfo.logo_mini_url || ENTERPRISE_APP_CONFIG.logo.mini,
        alt: appInfo.app_name || 'App Logo',
      },
      footer: {
        ...ENTERPRISE_APP_CONFIG.footer,
        copyrightOwner,
        copyrightUrl:
          appInfo.footer_copyright_url ||
          ENTERPRISE_APP_CONFIG.footer.copyrightUrl,
        links:
          Array.isArray(appInfo.footer_links) && appInfo.footer_links.length > 0
            ? appInfo.footer_links
            : ENTERPRISE_APP_CONFIG.footer.links,
      },
    };
  }, [appInfo]);

  const topBanner = useMemo(() => {
    const hasMaintenance = Boolean(appInfo.maintenance_mode);
    const hasAnnouncement = Boolean(
      appInfo.announcement_enabled && appInfo.announcement_text,
    );
    if (!hasMaintenance && !hasAnnouncement) return null;

    return (
      <div className="container-fluid mb-4 space-y-2.5 no-print">
        {hasMaintenance && (
          <Alert variant="warning" appearance="light" size="sm">
            <AlertIcon>
              <AlertTriangle className="size-4" />
            </AlertIcon>
            <AlertTitle className="text-xs font-medium">
              Mode Pemeliharaan Aktif:{' '}
              {appInfo.maintenance_message ||
                'Sistem sedang dalam pemeliharaan terjadwal.'}
            </AlertTitle>
          </Alert>
        )}
        {hasAnnouncement && (
          <Alert
            variant={
              appInfo.announcement_variant === 'warning'
                ? 'warning'
                : appInfo.announcement_variant === 'success'
                  ? 'success'
                  : 'info'
            }
            appearance="light"
            size="sm"
          >
            <AlertIcon>
              {appInfo.announcement_variant === 'info' ? (
                <Info className="size-4" />
              ) : (
                <Megaphone className="size-4" />
              )}
            </AlertIcon>
            <AlertTitle className="text-xs font-medium">
              {appInfo.announcement_text}
            </AlertTitle>
          </Alert>
        )}
      </div>
    );
  }, [
    appInfo.maintenance_mode,
    appInfo.maintenance_message,
    appInfo.announcement_enabled,
    appInfo.announcement_variant,
    appInfo.announcement_text,
  ]);

  return (
    <AppLayout
      navigation={ENTERPRISE_NAVIGATION}
      config={liveConfig}
      defaultSidebarTheme={appInfo.default_sidebar_theme || 'light'}
      headerProps={{
        extraActions: <WorkspaceContextSwitcher />,
      }}
      topBanner={topBanner}
    />
  );
}
