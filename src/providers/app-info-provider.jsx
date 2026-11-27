import { createContext, useContext, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { siteConfig } from '@/config';
import { toAbsoluteUrl } from '@/lib/helpers';
import { queryKeys } from '@/lib/query-keys';
import { apiClient } from '@/services/api-client';

export const DEFAULT_APP_INFO = {
  app_name: siteConfig.name || 'Enterprise Instansi Boilerplate',
  app_short_name: 'E-INSTANSI',
  browser_title: siteConfig.name || 'Enterprise Instansi Boilerplate',
  app_tagline: 'Sistem Informasi Terpadu Kepegawaian, Dokumen & Tata Kelola Instansi',
  app_description: '',
  app_version: '1.3.0',
  build_number: '2026.11.27',
  release_date: '2026-11-27',
  environment_badge: 'production',
  logo_light_url: '/media/app/default-logo.svg',
  logo_dark_url: '/media/app/default-logo-dark.svg',
  logo_mini_url: '/media/app/mini-logo.svg',
  favicon_url: '/media/app/favicon.ico',
  default_sidebar_theme: 'light',
  auth_headline: 'Portal Layanan Enterprise Instansi',
  auth_description:
    'Akses terpusat dan terverifikasi untuk pengelolaan SIMPEG, dokumen instansi, tata kelola RBAC, serta jejak audit lintas perangkat daerah.',
  organization_name: 'Pemerintah Daerah — Sekretariat Daerah',
  organization_short_name: 'Setda',
  support_email: 'helpdesk@instansi.go.id',
  support_phone: '',
  footer_copyright_owner: 'Pemerintah Daerah — Diskominfo & BKPSDM',
  footer_copyright_url: 'https://instansi.go.id',
  footer_note: '',
  footer_links: [],
  timezone: 'Asia/Jakarta',
  locale: 'id-ID',
  date_format: 'dd MMM yyyy',
  currency_code: 'IDR',
  announcement_enabled: false,
  announcement_variant: 'info',
  announcement_text: '',
  maintenance_mode: false,
  maintenance_message: '',
  allow_self_registration: true,
  feature_flags: {
    module_simpeg: true,
    module_documents: true,
    module_rbac: true,
    module_audit_logs: true,
    module_perencanaan: false,
    module_keuangan: false,
    module_sekretariat: false,
    feature_auto_provision_user: true,
    feature_csv_export: true,
    feature_dark_sidebar: true,
  },
};

const AppInfoContext = createContext({
  appInfo: DEFAULT_APP_INFO,
  isLoading: false,
});

export function AppInfoProvider({ children }) {
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.appInfo.public,
    queryFn: async () => {
      const res = await apiClient.get('/app-info/public');
      return res?.data || res;
    },
    staleTime: 1000 * 60 * 5,
    retry: 0,
  });

  const appInfo = useMemo(
    () => ({
      ...DEFAULT_APP_INFO,
      ...(data || {}),
      feature_flags: {
        ...DEFAULT_APP_INFO.feature_flags,
        ...(data?.feature_flags || {}),
      },
    }),
    [data],
  );

  // Sync browser favicon dynamically whenever appInfo.favicon_url updates
  useEffect(() => {
    if (typeof document === 'undefined' || !appInfo.favicon_url) return;
    const href = appInfo.favicon_url.startsWith('/uploads/')
      ? appInfo.favicon_url
      : toAbsoluteUrl(appInfo.favicon_url);

    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = href;
  }, [appInfo.favicon_url]);

  const value = useMemo(() => ({ appInfo, isLoading }), [appInfo, isLoading]);

  return (
    <AppInfoContext.Provider value={value}>{children}</AppInfoContext.Provider>
  );
}

export function useAppInfo() {
  return useContext(AppInfoContext);
}
