import { describe, expect, it } from 'vitest';
import {
  buildUserAccessSchema,
  computeEffectivePermissionsPreview,
  permissionSchema,
  roleSchema,
  slugifyRoleName,
} from '../schemas/rbac.schema';

describe('Enterprise RBAC schema & effective permission preview', () => {
  const rolesCatalog = [
    {
      id: 1,
      slug: 'superadmin',
      name: 'Super Administrator',
      permissions: ['documents.view', 'rbac.roles.manage'],
    },
    {
      id: 2,
      slug: 'operator',
      name: 'Operator Unit Kerja',
      permissions: ['documents.view', 'documents.create', 'documents.export'],
    },
    {
      id: 3,
      slug: 'verifikator',
      name: 'Verifikator / PPK',
      permissions: ['documents.view', 'documents.verify'],
    },
  ];

  const permissionsCatalog = [
    { id: 10, slug: 'documents.view', module: 'documents' },
    { id: 11, slug: 'documents.create', module: 'documents' },
    { id: 12, slug: 'documents.export', module: 'documents' },
    { id: 13, slug: 'documents.verify', module: 'documents' },
    { id: 14, slug: 'audit.logs.export', module: 'audit' },
  ];

  it('slugifies Indonesian role names consistently', () => {
    expect(slugifyRoleName('Bendahara Pengeluaran (OPD)')).toBe(
      'bendahara_pengeluaran_opd',
    );
    expect(slugifyRoleName('  Kepala Bidang Keuangan  ')).toBe(
      'kepala_bidang_keuangan',
    );
  });

  it('resolves superadmin role as wildcard access', () => {
    const result = computeEffectivePermissionsPreview({
      roleAssignments: [{ role_id: 1, org_unit_id: null, expires_at: '' }],
      permissionOverrides: [],
      rolesCatalog,
      permissionsCatalog,
    });

    expect(result.isSuperadmin).toBe(true);
    expect(result.effective).toEqual(['*']);
  });

  it('ignores expired Plt. role assignments and enforces deny > allow > role precedence', () => {
    const now = new Date('2026-06-15T12:00:00Z');
    const result = computeEffectivePermissionsPreview({
      roleAssignments: [
        { role_id: 2, org_unit_id: null, expires_at: '' },
        { role_id: 3, org_unit_id: 1, expires_at: '2026-06-01' }, // expired
      ],
      permissionOverrides: [
        {
          permission_id: 12,
          effect: 'deny',
          reason: 'Batasi ekspor',
          expires_at: '',
        },
        {
          permission_id: 14,
          effect: 'allow',
          reason: 'Tugas audit',
          expires_at: '2026-07-01',
        },
      ],
      rolesCatalog,
      permissionsCatalog,
      now,
    });

    expect(result.isSuperadmin).toBe(false);
    expect(result.effective).toContain('documents.view');
    expect(result.effective).toContain('documents.create');
    expect(result.effective).toContain('audit.logs.export');
    // Expired verifikator ignored
    expect(result.effective).not.toContain('documents.verify');
    // Direct DENY overrides Operator grant
    expect(result.effective).not.toContain('documents.export');
    expect(result.sources['documents.export']?.effect).toBe('deny');
    expect(result.sources['audit.logs.export']?.effect).toBe('allow');
  });

  it('validates role, permission, and user access Zod schemas', () => {
    expect(
      roleSchema.safeParse({
        name: 'Bendahara OPD',
        slug: 'bendahara_opd',
        scope: 'org_unit',
        color: 'green',
        icon: 'shield-check',
        permissions: ['documents.view'],
      }).success,
    ).toBe(true);

    expect(
      permissionSchema.safeParse({
        slug: 'INVALID SLUG',
        module: 'simpeg',
        display_name: 'Bad',
        action: 'view',
      }).success,
    ).toBe(false);

    expect(
      buildUserAccessSchema(false).safeParse({
        name: 'Rina Kartika',
        email: 'rina@instansi.go.id',
        org_unit_id: 1,
        password: 'password123',
        is_active: true,
        role_assignments: [{ role_id: 2, org_unit_id: null }],
        permission_overrides: [],
      }).success,
    ).toBe(true);
  });
});
