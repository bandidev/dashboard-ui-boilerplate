import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Download,
  LoaderCircleIcon,
  RotateCcw,
  Save,
} from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { Can } from '@/components/common';
import { Alert, AlertDescription, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { usePermission } from '@/providers/auth';
import { applyServerErrorsToForm } from '@/services/api-client';
import { AppInfoSummaryCard } from '../components/app-info-summary-card';
import { BrandingIconsTab } from '../components/branding-icons-tab';
import { IdentityVersionTab } from '../components/identity-version-tab';
import { LiveBrandPreviewCard } from '../components/live-brand-preview-card';
import { ModulesFeaturesTab } from '../components/modules-features-tab';
import { OperationsLocaleTab } from '../components/operations-locale-tab';
import { OrganizationContactTab } from '../components/organization-contact-tab';
import { SystemDiagnosticsTab } from '../components/system-diagnostics-tab';
import {
  useAppDiagnosticsQuery,
  useAppInfoDetailQuery,
  useUpdateAppInfoMutation,
} from '../hooks/use-app-info';
import { appProfileSchema } from '../schemas/app-info.schema';

const FORM_ID = 'enterprise-app-info-form';

const DEFAULT_FORM_VALUES = {
  app_name: 'Enterprise Instansi Boilerplate',
  app_short_name: 'E-INSTANSI',
  browser_title: 'Enterprise Instansi Boilerplate',
  app_tagline: '',
  app_description: '',
  app_version: '1.3.0',
  build_number: '',
  release_date: '',
  environment_badge: 'production',

  logo_light_url: '/media/app/default-logo.svg',
  logo_dark_url: '/media/app/default-logo-dark.svg',
  logo_mini_url: '/media/app/mini-logo.svg',
  favicon_url: '/media/app/favicon.ico',
  default_sidebar_theme: 'light',
  auth_headline: '',
  auth_description: '',

  organization_name: 'Pemerintah Daerah — Sekretariat Daerah',
  organization_short_name: '',
  organization_code: '',
  organization_npwp: '',
  organization_address: '',
  organization_website: '',
  support_email: '',
  support_phone: '',
  support_whatsapp: '',
  support_hours: '',

  footer_copyright_owner: 'Pemerintah Daerah',
  footer_copyright_url: '',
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
  session_timeout_minutes: 120,
  audit_retention_days: 365,

  feature_flags: {},
};

function mapProfileToForm(profile) {
  if (!profile) return DEFAULT_FORM_VALUES;
  return {
    app_name: profile.app_name || '',
    app_short_name: profile.app_short_name || '',
    browser_title: profile.browser_title || profile.app_name || '',
    app_tagline: profile.app_tagline || '',
    app_description: profile.app_description || '',
    app_version: profile.app_version || '1.0.0',
    build_number: profile.build_number || '',
    release_date: profile.release_date || '',
    environment_badge: profile.environment_badge || 'production',

    logo_light_url: profile.logo_light_url || '',
    logo_dark_url: profile.logo_dark_url || '',
    logo_mini_url: profile.logo_mini_url || '',
    favicon_url: profile.favicon_url || '',
    default_sidebar_theme: profile.default_sidebar_theme || 'light',
    auth_headline: profile.auth_headline || '',
    auth_description: profile.auth_description || '',

    organization_name: profile.organization_name || '',
    organization_short_name: profile.organization_short_name || '',
    organization_code: profile.organization_code || '',
    organization_npwp: profile.organization_npwp || '',
    organization_address: profile.organization_address || '',
    organization_website: profile.organization_website || '',
    support_email: profile.support_email || '',
    support_phone: profile.support_phone || '',
    support_whatsapp: profile.support_whatsapp || '',
    support_hours: profile.support_hours || '',

    footer_copyright_owner: profile.footer_copyright_owner || '',
    footer_copyright_url: profile.footer_copyright_url || '',
    footer_note: profile.footer_note || '',
    footer_links: Array.isArray(profile.footer_links)
      ? profile.footer_links.map((l) => ({
          label: l?.label || '',
          href: l?.href || '',
        }))
      : [],

    timezone: profile.timezone || 'Asia/Jakarta',
    locale: profile.locale || 'id-ID',
    date_format: profile.date_format || 'dd MMM yyyy',
    currency_code: profile.currency_code || 'IDR',
    announcement_enabled: Boolean(profile.announcement_enabled),
    announcement_variant: profile.announcement_variant || 'info',
    announcement_text: profile.announcement_text || '',
    maintenance_mode: Boolean(profile.maintenance_mode),
    maintenance_message: profile.maintenance_message || '',
    allow_self_registration: Boolean(profile.allow_self_registration),
    session_timeout_minutes: Number(profile.session_timeout_minutes ?? 120),
    audit_retention_days: Number(profile.audit_retention_days ?? 365),

    feature_flags: profile.feature_flags || {},
  };
}

function normalizeNullables(values) {
  const nullableKeys = [
    'app_tagline',
    'app_description',
    'build_number',
    'release_date',
    'logo_light_url',
    'logo_dark_url',
    'logo_mini_url',
    'favicon_url',
    'auth_headline',
    'auth_description',
    'organization_short_name',
    'organization_code',
    'organization_npwp',
    'organization_address',
    'organization_website',
    'support_email',
    'support_phone',
    'support_whatsapp',
    'support_hours',
    'footer_copyright_url',
    'footer_note',
    'announcement_text',
    'maintenance_message',
  ];

  const payload = { ...values };
  for (const key of nullableKeys) {
    if (typeof payload[key] === 'string' && payload[key].trim() === '') {
      payload[key] = null;
    }
  }
  return payload;
}

const TAB_FIELD_MAP = {
  identity: [
    'app_name',
    'app_short_name',
    'browser_title',
    'app_tagline',
    'app_description',
    'app_version',
    'build_number',
    'release_date',
    'environment_badge',
  ],
  branding: [
    'logo_light_url',
    'logo_dark_url',
    'logo_mini_url',
    'favicon_url',
    'default_sidebar_theme',
    'auth_headline',
    'auth_description',
  ],
  organization: [
    'organization_name',
    'organization_short_name',
    'organization_code',
    'organization_npwp',
    'organization_address',
    'organization_website',
    'support_email',
    'support_phone',
    'support_whatsapp',
    'support_hours',
    'footer_copyright_owner',
    'footer_copyright_url',
    'footer_note',
    'footer_links',
  ],
  operations: [
    'timezone',
    'locale',
    'date_format',
    'currency_code',
    'announcement_enabled',
    'announcement_variant',
    'announcement_text',
    'maintenance_mode',
    'maintenance_message',
    'allow_self_registration',
    'session_timeout_minutes',
    'audit_retention_days',
  ],
  modules: ['feature_flags'],
};

/**
 * Enterprise App Info & Settings Page.
 * Modeled verbatim after `DESIGN.md`, `store-inventory/settings-sheet.jsx`,
 * `general-settings/*`, and Metronic `account-basic-content.tsx` (`xl:grid-cols-3`).
 */
export function AppInfoPage() {
  useDocumentTitle('Info Aplikasi');

  const { hasPermission } = usePermission();
  const canManage = hasPermission('settings.app.manage');
  const [activeTab, setActiveTab] = useState('identity');

  const profileQuery = useAppInfoDetailQuery();
  const diagnosticsQuery = useAppDiagnosticsQuery({ enabled: true });
  const updateMutation = useUpdateAppInfoMutation();

  const profile = profileQuery.data;
  const diagnostics = diagnosticsQuery.data;

  const form = useForm({
    resolver: zodResolver(appProfileSchema),
    defaultValues: DEFAULT_FORM_VALUES,
  });

  const {
    handleSubmit,
    reset,
    control,
    setError,
    formState: { isDirty },
  } = form;

  const watchedValues = useWatch({ control });
  useUnsavedChanges(isDirty);

  useEffect(() => {
    if (profile) {
      reset(mapProfileToForm(profile));
    }
  }, [profile, reset]);

  const handleSave = async (values) => {
    try {
      const res = await updateMutation.mutateAsync(normalizeNullables(values));
      if (res?.profile) {
        reset(mapProfileToForm(res.profile));
      }
    } catch (err) {
      applyServerErrorsToForm(err, setError);
      if (err?.status === 422) {
        toast.error('Periksa kembali isian formulir yang ditandai merah.');
      }
    }
  };

  const handleInvalid = (formErrors) => {
    const firstKey = Object.keys(formErrors)[0];
    if (firstKey) {
      const targetTab = Object.entries(TAB_FIELD_MAP).find(([, keys]) =>
        keys.includes(firstKey),
      )?.[0];
      if (targetTab) {
        setActiveTab(targetTab);
      }
    }
    toast.error('Beberapa field belum valid. Silakan periksa tab terkait.');
  };

  const handleResetChanges = () => {
    if (profile) {
      reset(mapProfileToForm(profile));
      toast.info('Perubahan belum tersimpan dikembalikan.');
    }
  };

  const handleExportSnapshot = () => {
    const snapshot = {
      exported_at: new Date().toISOString(),
      profile: profile || watchedValues,
      diagnostics: diagnostics || null,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const ver = (profile?.app_version || '1.0.0').replace(/[^a-zA-Z0-9.-]/g, '');
    a.href = url;
    a.download = `app-info-snapshot-v${ver}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Snapshot JSON berhasil diunduh.');
  };

  return (
    <div className="container-fluid space-y-5 lg:space-y-6 pb-8">
      {/* Page Header — canonical DESIGN.md pattern */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground leading-tight">
            Info &amp; Pengaturan Aplikasi
          </h1>
          <p className="text-sm text-muted-foreground">
            {profile
              ? `v${profile.app_version} • ${profile.organization_name}`
              : 'Kelola identitas, versi, branding, kontak instansi, kebijakan operasional, dan diagnostik sistem.'}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleExportSnapshot}
          >
            <Download className="size-4" />
            Ekspor JSON
          </Button>

          {canManage && isDirty && (
            <Button
              type="button"
              variant="outline"
              onClick={handleResetChanges}
              disabled={updateMutation.isPending}
            >
              <RotateCcw className="size-4" />
              Batalkan Perubahan
            </Button>
          )}

          <Can permission="settings.app.manage">
            <Button
              type="submit"
              form={FORM_ID}
              variant="mono"
              disabled={updateMutation.isPending || profileQuery.isLoading}
            >
              {updateMutation.isPending ? (
                <LoaderCircleIcon className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Simpan Perubahan
            </Button>
          </Can>
        </div>
      </div>

      {/* Error banner if initial fetch failed */}
      {profileQuery.isError && (
        <Alert variant="destructive" appearance="light">
          <AlertIcon>
            <AlertCircle className="size-4" />
          </AlertIcon>
          <div>
            <AlertTitle>Gagal memuat konfigurasi aplikasi</AlertTitle>
            <AlertDescription>
              {profileQuery.error?.message ||
                'Terjadi kendala koneksi ke API Laravel.'}
            </AlertDescription>
          </div>
        </Alert>
      )}

      {/* Summary Bar — verbatim total-asset.jsx pattern */}
      <AppInfoSummaryCard
        profile={profile}
        diagnostics={diagnostics}
        isLoading={profileQuery.isLoading}
      />

      {/* Main Content: Boxed Tabs + Desktop 2:1 Grid */}
      {profileQuery.isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-7.5">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
          <div className="lg:col-span-1 space-y-4">
            <Skeleton className="h-80 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        </div>
      ) : (
        <form
          id={FORM_ID}
          onSubmit={handleSubmit(handleSave, handleInvalid)}
          noValidate
        >
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="space-y-5"
          >
            {/* Boxed TabsList copied verbatim from settings-sheet.jsx */}
            <div className="overflow-x-auto pb-0.5">
              <TabsList className="inline-flex whitespace-nowrap border border-border/80 bg-muted/80 [&_[data-slot=tabs-trigger]]:text-foreground [&_[data-slot=tabs-trigger]]:font-normal [&_[data-slot=tabs-trigger][data-state=active]]:shadow-sm [&_[data-slot=tabs-trigger][data-state=active]]:font-medium">
                <TabsTrigger value="identity">Identitas &amp; Versi</TabsTrigger>
                <TabsTrigger value="branding">Branding &amp; Ikon</TabsTrigger>
                <TabsTrigger value="organization">Profil Instansi</TabsTrigger>
                <TabsTrigger value="operations">
                  Lokalisasi &amp; Operasional
                </TabsTrigger>
                <TabsTrigger value="modules">Modul &amp; Fitur</TabsTrigger>
                <TabsTrigger value="diagnostics">Diagnostik Sistem</TabsTrigger>
              </TabsList>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-7.5 items-start">
              <div className="lg:col-span-2 min-w-0">
                <TabsContent value="identity" className="mt-0">
                  <IdentityVersionTab
                    form={form}
                    profile={profile}
                    canManage={canManage}
                  />
                </TabsContent>

                <TabsContent value="branding" className="mt-0">
                  <BrandingIconsTab form={form} canManage={canManage} />
                </TabsContent>

                <TabsContent value="organization" className="mt-0">
                  <OrganizationContactTab form={form} canManage={canManage} />
                </TabsContent>

                <TabsContent value="operations" className="mt-0">
                  <OperationsLocaleTab form={form} canManage={canManage} />
                </TabsContent>

                <TabsContent value="modules" className="mt-0">
                  <ModulesFeaturesTab form={form} canManage={canManage} />
                </TabsContent>

                <TabsContent value="diagnostics" className="mt-0">
                  <SystemDiagnosticsTab
                    diagnostics={diagnostics}
                    isLoading={diagnosticsQuery.isLoading}
                    isFetching={diagnosticsQuery.isFetching}
                    onRefetch={() => diagnosticsQuery.refetch()}
                    onExportJson={handleExportSnapshot}
                  />
                </TabsContent>
              </div>

              <div className="lg:col-span-1 lg:sticky lg:top-20 min-w-0">
                <LiveBrandPreviewCard values={watchedValues} profile={profile} />
              </div>
            </div>
          </Tabs>
        </form>
      )}
    </div>
  );
}

export default AppInfoPage;
