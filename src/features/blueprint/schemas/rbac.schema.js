import { z } from 'zod';

export const ROLE_SCOPE_OPTIONS = [
  {
    value: 'org_unit',
    label: 'Per Unit Kerja (OPD)',
    description: 'Berlaku pada unit kerja/OPD tertentu atau lintas unit bila ditugaskan.',
  },
  {
    value: 'global',
    label: 'Global (Lintas Instansi)',
    description: 'Berlaku menyeluruh lintas seluruh Perangkat Daerah.',
  },
];

export const ROLE_COLOR_OPTIONS = [
  {
    value: 'blue',
    label: 'Biru',
    iconClass: 'size-5 text-blue-500',
    stroke: 'stroke-blue-200 dark:stroke-blue-950',
    fill: 'fill-blue-50 dark:fill-blue-950/30',
    dotClass: 'bg-blue-500',
  },
  {
    value: 'green',
    label: 'Hijau',
    iconClass: 'size-5 text-green-500',
    stroke: 'stroke-green-200 dark:stroke-green-950',
    fill: 'fill-green-50 dark:fill-green-950/30',
    dotClass: 'bg-green-500',
  },
  {
    value: 'violet',
    label: 'Ungu',
    iconClass: 'size-5 text-violet-500',
    stroke: 'stroke-violet-200 dark:stroke-violet-950',
    fill: 'fill-violet-50 dark:fill-violet-950/30',
    dotClass: 'bg-violet-500',
  },
  {
    value: 'orange',
    label: 'Oranye',
    iconClass: 'size-5 text-orange-500',
    stroke: 'stroke-orange-200 dark:stroke-orange-950',
    fill: 'fill-orange-50 dark:fill-orange-950/30',
    dotClass: 'bg-orange-500',
  },
  {
    value: 'red',
    label: 'Merah',
    iconClass: 'size-5 text-destructive',
    stroke: 'stroke-red-200 dark:stroke-red-950',
    fill: 'fill-red-50 dark:fill-red-950/30',
    dotClass: 'bg-destructive',
  },
  {
    value: 'slate',
    label: 'Netral',
    iconClass: 'size-5 text-muted-foreground',
    stroke: 'stroke-input',
    fill: 'fill-muted/30',
    dotClass: 'bg-zinc-400',
  },
];

export const ROLE_ICON_OPTIONS = [
  { value: 'settings', label: 'Pengaturan' },
  { value: 'file-edit', label: 'Operator' },
  { value: 'shield-check', label: 'Verifikasi' },
  { value: 'user-check', label: 'Penyetuju' },
  { value: 'eye', label: 'Audit' },
  { value: 'users', label: 'Tim / SDM' },
  { value: 'key-round', label: 'Keamanan' },
  { value: 'briefcase', label: 'Jabatan' },
];

export const PERMISSION_ACTION_OPTIONS = [
  { value: 'view', label: 'Lihat (View)' },
  { value: 'create', label: 'Buat (Create)' },
  { value: 'update', label: 'Ubah (Update)' },
  { value: 'delete', label: 'Hapus (Delete)' },
  { value: 'submit', label: 'Ajukan (Submit)' },
  { value: 'verify', label: 'Verifikasi (Verify)' },
  { value: 'approve', label: 'Setujui (Approve)' },
  { value: 'reject', label: 'Tolak (Reject)' },
  { value: 'export', label: 'Ekspor (Export)' },
  { value: 'manage', label: 'Kelola Penuh (Manage)' },
];

export const PERMISSION_MODULE_OPTIONS = [
  { value: 'documents', label: 'Dokumen Instansi' },
  { value: 'simpeg', label: 'SIMPEG / HRIS' },
  { value: 'perencanaan', label: 'Perencanaan (Renstra / RKPD)' },
  { value: 'keuangan', label: 'Penatausahaan & Keuangan' },
  { value: 'sekretariat', label: 'Sekretariat & SPPD' },
  { value: 'rbac', label: 'Tata Kelola RBAC' },
  { value: 'audit', label: 'Audit & Keamanan' },
];

export const MATRIX_ACTION_BUCKETS = [
  { key: 'view', label: 'Lihat', actions: ['view'] },
  { key: 'create', label: 'Buat', actions: ['create'] },
  { key: 'update', label: 'Ubah', actions: ['update'] },
  { key: 'delete', label: 'Hapus', actions: ['delete'] },
  {
    key: 'workflow',
    label: 'Workflow / Kelola',
    actions: ['submit', 'verify', 'approve', 'reject', 'manage'],
  },
  { key: 'export', label: 'Ekspor', actions: ['export'] },
];

export function slugifyRoleName(input = '') {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

/**
 * Computes live effective permission preview in the UI matching backend `RbacService` precedence:
 * 1. Any non-expired `superadmin` role -> wildcard
 * 2. Union of permissions from non-expired role assignments
 * 3. + non-expired `allow` direct overrides
 * 4. - non-expired `deny` direct overrides (deny always wins)
 */
export function computeEffectivePermissionsPreview({
  roleAssignments = [],
  permissionOverrides = [],
  rolesCatalog = [],
  permissionsCatalog = [],
  now = new Date(),
}) {
  const roleById = new Map(rolesCatalog.map((r) => [Number(r.id), r]));
  const permById = new Map(permissionsCatalog.map((p) => [Number(p.id), p]));

  const isNotExpired = (expiresAt) => {
    if (!expiresAt) return true;
    const d = new Date(expiresAt);
    if (Number.isNaN(d.getTime())) return true;
    // Treat date-only strings as valid through end of that day
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(expiresAt))) {
      d.setHours(23, 59, 59, 999);
    }
    return d.getTime() >= now.getTime();
  };

  let isSuperadmin = false;
  const fromRolesMap = new Map();

  for (const row of roleAssignments) {
    const role = roleById.get(Number(row.role_id));
    if (!role || !isNotExpired(row.expires_at)) continue;
    if (role.slug === 'superadmin') {
      isSuperadmin = true;
    }
    for (const slug of role.permissions || []) {
      const existing = fromRolesMap.get(slug) || [];
      if (!existing.includes(role.name)) {
        existing.push(role.name);
      }
      fromRolesMap.set(slug, existing);
    }
  }

  const allowSet = new Set();
  const denySet = new Set();
  const reasonMap = new Map();

  for (const ov of permissionOverrides) {
    const perm = permById.get(Number(ov.permission_id));
    if (!perm || !isNotExpired(ov.expires_at)) continue;
    if (ov.reason) reasonMap.set(perm.slug, ov.reason);
    if (ov.effect === 'deny') {
      denySet.add(perm.slug);
    } else {
      allowSet.add(perm.slug);
    }
  }

  const effectiveSet = new Set();
  const sources = {};

  const allSlugs = new Set([
    ...fromRolesMap.keys(),
    ...allowSet.values(),
    ...denySet.values(),
  ]);

  for (const slug of allSlugs) {
    if (denySet.has(slug)) {
      sources[slug] = {
        effect: 'deny',
        roles: fromRolesMap.get(slug) || [],
        reason: reasonMap.get(slug) || null,
      };
    } else if (allowSet.has(slug)) {
      effectiveSet.add(slug);
      sources[slug] = {
        effect: 'allow',
        roles: fromRolesMap.get(slug) || [],
        reason: reasonMap.get(slug) || null,
      };
    } else {
      effectiveSet.add(slug);
      sources[slug] = {
        effect: 'role',
        roles: fromRolesMap.get(slug) || [],
        reason: null,
      };
    }
  }

  return {
    isSuperadmin,
    effective: isSuperadmin ? ['*'] : Array.from(effectiveSet).sort(),
    directAllows: Array.from(allowSet).sort(),
    directDenies: Array.from(denySet).sort(),
    sources,
  };
}

export const roleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Nama role minimal 3 karakter.')
    .max(120, 'Nama role maksimal 120 karakter.'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug role minimal 2 karakter.')
    .max(64, 'Slug maksimal 64 karakter.')
    .regex(
      /^[a-z][a-z0-9_-]*$/,
      'Slug hanya boleh huruf kecil, angka, (-) atau (_), diawali huruf.',
    ),
  description: z.string().trim().max(255).optional().or(z.literal('')),
  scope: z.enum(['global', 'org_unit'], {
    message: 'Pilih lingkup role.',
  }),
  color: z.enum(['blue', 'green', 'violet', 'orange', 'red', 'slate']),
  icon: z.string().min(1).max(40),
  permissions: z.array(z.string()).default([]),
});

export const permissionSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3, 'Slug izin minimal 3 karakter.')
    .max(120)
    .regex(
      /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){1,2}$/,
      'Format slug harus modul.aksi atau modul.resource.aksi (contoh: simpeg.cuti.approve).',
    ),
  module: z
    .string()
    .trim()
    .min(2, 'Modul wajib dipilih.')
    .max(64)
    .regex(/^[a-z][a-z0-9_-]*$/, 'Nama modul harus huruf kecil tanpa spasi.'),
  display_name: z
    .string()
    .trim()
    .min(3, 'Nama tampilan minimal 3 karakter.')
    .max(120),
  action: z.enum([
    'view',
    'create',
    'update',
    'delete',
    'submit',
    'verify',
    'approve',
    'reject',
    'export',
    'manage',
  ]),
  description: z.string().trim().max(255).optional().or(z.literal('')),
});

export function buildUserAccessSchema(isEdit = false) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(3, 'Nama lengkap minimal 3 karakter.')
      .max(255),
    nip: z
      .string()
      .trim()
      .max(30, 'NIP maksimal 30 karakter.')
      .optional()
      .or(z.literal('')),
    email: z.string().trim().email('Format email instansi tidak valid.'),
    org_unit_id: z.coerce
      .number({ message: 'Unit kerja (OPD) wajib dipilih.' })
      .int()
      .positive('Unit kerja (OPD) wajib dipilih.'),
    password: isEdit
      ? z
          .string()
          .optional()
          .refine(
            (val) => !val || val.length >= 8,
            'Kata sandi baru minimal 8 karakter.',
          )
      : z.string().min(8, 'Kata sandi wajib diisi (minimal 8 karakter).'),
    is_active: z.boolean().default(true),
    role_assignments: z
      .array(
        z.object({
          role_id: z.coerce
            .number({ message: 'Pilih role.' })
            .int()
            .positive('Pilih role.'),
          org_unit_id: z
            .union([z.coerce.number().int().positive(), z.literal(''), z.null()])
            .optional()
            .transform((val) => (val === '' || val === undefined ? null : val)),
          expires_at: z.string().nullable().optional(),
        }),
      )
      .min(1, 'Minimal satu penugasan role wajib ditambahkan.'),
    permission_overrides: z
      .array(
        z.object({
          permission_id: z.coerce
            .number({ message: 'Pilih izin.' })
            .int()
            .positive('Pilih izin.'),
          effect: z.enum(['allow', 'deny']),
          reason: z.string().trim().max(255).optional().or(z.literal('')),
          expires_at: z.string().nullable().optional(),
        }),
      )
      .default([]),
  });
}
