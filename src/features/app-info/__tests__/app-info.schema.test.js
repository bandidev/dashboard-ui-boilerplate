import { describe, expect, it } from 'vitest';
import { appProfileSchema, appReleaseSchema } from '../schemas/app-info.schema';

describe('app-info.schema — Enterprise App Info & Release validation', () => {
  const validProfile = {
    app_name: 'Enterprise Instansi Boilerplate',
    app_short_name: 'E-INSTANSI',
    browser_title: 'Portal Enterprise',
    app_version: '1.3.0',
    environment_badge: 'production',
    default_sidebar_theme: 'light',
    organization_name: 'Pemerintah Daerah — Sekretariat Daerah',
    organization_website: 'https://instansi.go.id',
    support_email: 'helpdesk@instansi.go.id',
    footer_copyright_owner: 'Pemerintah Daerah',
    footer_copyright_url: 'https://instansi.go.id',
    footer_links: [{ label: 'Panduan', href: 'https://instansi.go.id/docs' }],
    timezone: 'Asia/Jakarta',
    locale: 'id-ID',
    date_format: 'dd MMM yyyy',
    currency_code: 'IDR',
    announcement_enabled: false,
    announcement_variant: 'info',
    maintenance_mode: false,
    allow_self_registration: true,
    session_timeout_minutes: 120,
    audit_retention_days: 365,
    feature_flags: { module_simpeg: true },
  };

  it('accepts a complete valid enterprise app profile payload', () => {
    const res = appProfileSchema.safeParse(validProfile);
    expect(res.success).toBe(true);
  });

  it('rejects non-SemVer versions, invalid URLs, and out-of-range timeouts', () => {
    const res = appProfileSchema.safeParse({
      ...validProfile,
      app_version: 'v1.3',
      organization_website: 'not-a-url',
      support_email: 'invalid-email',
      session_timeout_minutes: 5,
    });
    expect(res.success).toBe(false);
    const paths = res.error.issues.map((i) => i.path[0]);
    expect(paths).toContain('app_version');
    expect(paths).toContain('organization_website');
    expect(paths).toContain('support_email');
    expect(paths).toContain('session_timeout_minutes');
  });

  it('validates release creation payload with SemVer version', () => {
    expect(
      appReleaseSchema.safeParse({
        version: '1.4.0',
        title: 'Rilis Modul Perencanaan',
        release_type: 'minor',
        released_at: '2026-12-01',
        is_current: true,
      }).success,
    ).toBe(true);

    expect(
      appReleaseSchema.safeParse({
        version: 'bad',
        title: 'A',
        release_type: 'minor',
        released_at: '',
      }).success,
    ).toBe(false);
  });
});
