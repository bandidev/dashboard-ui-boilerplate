import { z } from 'zod';

export const ENVIRONMENT_OPTIONS = [
  { value: 'production', label: 'Production (Live)', variant: 'success' },
  { value: 'staging', label: 'Staging / UAT', variant: 'warning' },
  { value: 'development', label: 'Development', variant: 'info' },
  { value: 'training', label: 'Pelatihan / Bimtek', variant: 'primary' },
];

export const ENVIRONMENT_META = Object.fromEntries(
  ENVIRONMENT_OPTIONS.map((o) => [o.value, o]),
);

export const RELEASE_TYPE_OPTIONS = [
  { value: 'major', label: 'Major', variant: 'primary' },
  { value: 'minor', label: 'Minor', variant: 'info' },
  { value: 'patch', label: 'Patch', variant: 'success' },
  { value: 'hotfix', label: 'Hotfix', variant: 'destructive' },
];

export const RELEASE_TYPE_META = Object.fromEntries(
  RELEASE_TYPE_OPTIONS.map((o) => [o.value, o]),
);

export const TIMEZONE_OPTIONS = [
  { value: 'Asia/Jakarta', label: 'WIB — Asia/Jakarta (UTC+07:00)' },
  { value: 'Asia/Makassar', label: 'WITA — Asia/Makassar (UTC+08:00)' },
  { value: 'Asia/Jayapura', label: 'WIT — Asia/Jayapura (UTC+09:00)' },
  { value: 'UTC', label: 'UTC (UTC+00:00)' },
];

export const LOCALE_OPTIONS = [
  { value: 'id-ID', label: 'Bahasa Indonesia (id-ID)' },
  { value: 'en-US', label: 'English United States (en-US)' },
];

export const DATE_FORMAT_OPTIONS = [
  { value: 'dd MMM yyyy', label: '27 Nov 2026 (dd MMM yyyy)' },
  { value: 'dd/MM/yyyy', label: '27/11/2026 (dd/MM/yyyy)' },
  { value: 'yyyy-MM-dd', label: '2026-11-27 (ISO yyyy-MM-dd)' },
];

export const ANNOUNCEMENT_VARIANTS = [
  { value: 'info', label: 'Informasi (Ungu / Info)' },
  { value: 'warning', label: 'Peringatan (Kuning / Warning)' },
  { value: 'success', label: 'Sukses (Hijau / Success)' },
];

export const BRANDING_SLOTS = [
  {
    slot: 'logo_light',
    field: 'logo_light_url',
    label: 'Logo Utama — Mode Terang',
    description: 'Tampil di header sidebar mode terang (rekomendasi SVG/PNG transparan tinggi 22–40px).',
    previewBg: 'bg-white',
  },
  {
    slot: 'logo_dark',
    field: 'logo_dark_url',
    label: 'Logo Utama — Mode Gelap / Dark Sidebar',
    description: 'Tampil pada tema gelap dan tampilan Dark Sidebar.',
    previewBg: 'bg-zinc-950',
  },
  {
    slot: 'logo_mini',
    field: 'logo_mini_url',
    label: 'Ikon Mini / Logo Collapsed',
    description: 'Tampil saat sidebar di-collapse (80px), mobile header, dan panel login.',
    previewBg: 'bg-accent/50',
  },
  {
    slot: 'favicon',
    field: 'favicon_url',
    label: 'Favicon Tab Browser',
    description: 'Ikon kecil pada tab browser (ICO, PNG, atau SVG 32×32px).',
    previewBg: 'bg-accent/50',
  },
];

export const MODULE_REGISTRY = [
  {
    key: 'module_simpeg',
    label: 'Kepegawaian (SIMPEG)',
    description: 'Manajemen ASN PNS, PPPK, PPPK Paruh Waktu, Pegawai BLUD & Profil 360°.',
    stage: 'Aktif',
  },
  {
    key: 'module_documents',
    label: 'Dokumen Instansi & Persetujuan',
    description: 'Pengelolaan dokumen operasional lintas OPD dengan Stepper 4 tahap.',
    stage: 'Aktif',
  },
  {
    key: 'module_rbac',
    label: 'Akses & Keamanan (RBAC)',
    description: 'Manajemen Role, Matriks Izin, penugasan multi-OPD/Plt., dan direct override.',
    stage: 'Aktif',
  },
  {
    key: 'module_audit_logs',
    label: 'Audit Log Aktivitas',
    description: 'Perekaman jejak audit JSONB old_values vs new_values seluruh mutasi sistem.',
    stage: 'Aktif',
  },
  {
    key: 'module_perencanaan',
    label: 'Perencanaan (Renstra, RKPD, RKA)',
    description: 'Penyusunan dokumen perencanaan strategis dan indikator kinerja daerah.',
    stage: 'Tahap Berikutnya',
  },
  {
    key: 'module_keuangan',
    label: 'Penatausahaan & Keuangan (DPA, SPP/SPM, SPJ)',
    description: 'Realisasi anggaran, akuntansi, dan verifikasi pertanggungjawaban.',
    stage: 'Tahap Berikutnya',
  },
  {
    key: 'module_sekretariat',
    label: 'Sekretariat (Notulen, SPPD, Agenda)',
    description: 'Administrasi pimpinan, surat perjalanan dinas, dan agenda rapat.',
    stage: 'Tahap Berikutnya',
  },
];

export const FEATURE_TOGGLES = [
  {
    key: 'feature_auto_provision_user',
    label: 'Auto-Provisioning Akun Login Pegawai',
    description: 'Otomatis membuat akun users & role RBAC setiap kali pegawai SIMPEG baru ditambahkan.',
  },
  {
    key: 'feature_csv_export',
    label: 'Ekspor CSV / DUK Instansi',
    description: 'Mengizinkan unduhan daftar pegawai, dokumen, dan audit log dalam format CSV UTF-8 BOM.',
  },
  {
    key: 'feature_dark_sidebar',
    label: 'Dukungan Mode Dark Sidebar',
    description: 'Menyediakan variasi sidebar gelap sesuai standar tata letak Metronic 9.5.0.',
  },
];

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine(
    (v) => !v || /^https?:\/\/.+/i.test(v),
    'URL harus diawali http:// atau https://.',
  );

const optionalEmail = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine(
    (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
    'Format alamat email tidak valid.',
  );

export const footerLinkSchema = z.object({
  label: z.string().trim().min(1, 'Label tautan wajib diisi.').max(60),
  href: z.string().trim().min(1, 'URL tautan wajib diisi.').max(255),
});

export const appProfileSchema = z.object({
  app_name: z.string().trim().min(2, 'Nama aplikasi minimal 2 karakter.').max(160),
  app_short_name: z.string().trim().min(2, 'Akronim minimal 2 karakter.').max(60),
  browser_title: z.string().trim().min(2, 'Judul tab browser wajib diisi.').max(160),
  app_tagline: z.string().trim().max(200).optional().nullable(),
  app_description: z.string().trim().max(1500).optional().nullable(),
  app_version: z
    .string()
    .trim()
    .regex(
      /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/,
      'Format versi harus SemVer (cth: 1.3.0 atau 2.0.0-beta.1).',
    ),
  build_number: z.string().trim().max(60).optional().nullable(),
  release_date: z.string().trim().optional().nullable(),
  environment_badge: z.enum(['production', 'staging', 'development', 'training']),

  logo_light_url: z.string().trim().max(255).optional().nullable(),
  logo_dark_url: z.string().trim().max(255).optional().nullable(),
  logo_mini_url: z.string().trim().max(255).optional().nullable(),
  favicon_url: z.string().trim().max(255).optional().nullable(),
  default_sidebar_theme: z.enum(['light', 'dark']),
  auth_headline: z.string().trim().max(160).optional().nullable(),
  auth_description: z.string().trim().max(600).optional().nullable(),

  organization_name: z.string().trim().min(2, 'Nama instansi wajib diisi.').max(200),
  organization_short_name: z.string().trim().max(80).optional().nullable(),
  organization_code: z.string().trim().max(40).optional().nullable(),
  organization_npwp: z.string().trim().max(40).optional().nullable(),
  organization_address: z.string().trim().max(500).optional().nullable(),
  organization_website: optionalUrl,
  support_email: optionalEmail,
  support_phone: z.string().trim().max(40).optional().nullable(),
  support_whatsapp: z.string().trim().max(40).optional().nullable(),
  support_hours: z.string().trim().max(120).optional().nullable(),

  footer_copyright_owner: z.string().trim().min(2, 'Pemilik hak cipta wajib diisi.').max(160),
  footer_copyright_url: optionalUrl,
  footer_note: z.string().trim().max(200).optional().nullable(),
  footer_links: z.array(footerLinkSchema).max(8).default([]),

  timezone: z.enum(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'UTC']),
  locale: z.enum(['id-ID', 'en-US']),
  date_format: z.enum(['dd MMM yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd']),
  currency_code: z.enum(['IDR', 'USD']),
  announcement_enabled: z.boolean(),
  announcement_variant: z.enum(['info', 'warning', 'success']),
  announcement_text: z.string().trim().max(500).optional().nullable(),
  maintenance_mode: z.boolean(),
  maintenance_message: z.string().trim().max(500).optional().nullable(),
  allow_self_registration: z.boolean(),
  session_timeout_minutes: z.coerce.number().int().min(15, 'Minimal 15 menit.').max(1440),
  audit_retention_days: z.coerce.number().int().min(30, 'Minimal 30 hari.').max(3650),

  feature_flags: z.record(z.string(), z.boolean()).default({}),
});

export const appReleaseSchema = z.object({
  version: z
    .string()
    .trim()
    .regex(
      /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/,
      'Format versi harus SemVer (cth: 1.4.0).',
    ),
  title: z.string().trim().min(3, 'Judul rilis minimal 3 karakter.').max(160),
  release_type: z.enum(['major', 'minor', 'patch', 'hotfix']),
  released_at: z.string().trim().min(1, 'Tanggal rilis wajib diisi.'),
  summary: z.string().trim().max(1000).optional().nullable(),
  highlights_text: z.string().optional().nullable(),
  is_current: z.boolean().default(true),
});
