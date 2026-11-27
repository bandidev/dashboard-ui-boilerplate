import { describe, expect, it } from 'vitest';
import {
  employeeFormSchema,
  estimateRetirementDate,
  formatNip,
} from '../schemas/simpeg.schema';

describe('simpeg.schema — 4-category domain validation & helpers', () => {
  const basePayload = {
    org_unit_id: 1,
    full_name: 'Ahmad Fauzi',
    gender: 'L',
    email: 'ahmad.fauzi@instansi.go.id',
    employment_status: 'aktif',
    join_date: '2024-01-01',
    position_title: 'Analis SDM',
    position_type: 'fungsional',
    base_salary: 3500000,
    allowance_amount: 4500000,
    service_incentive: 0,
  };

  it('formats 18-digit NIP cleanly and preserves non-18-digit BLUD identifiers', () => {
    expect(formatNip('198504122010011001')).toBe('19850412 201001 1 001');
    expect(formatNip('BLUD-2024-0112')).toBe('BLUD-2024-0112');
    expect(formatNip('')).toBe('-');
  });

  it('computes PNS retirement date as 1st of month following birth_date + bup_age', () => {
    expect(estimateRetirementDate('1985-04-12', 58)).toBe('2043-05-01');
    expect(estimateRetirementDate('1976-12-20', 60)).toBe('2037-01-01');
  });

  it('requires NIP 18 digit, rank, pns_status & birth_date for PNS', () => {
    const res = employeeFormSchema.safeParse({
      ...basePayload,
      category: 'pns',
      nip: '12345',
    });
    expect(res.success).toBe(false);
    const fields = res.error.issues.map((i) => i.path[0]);
    expect(fields).toContain('nip');
    expect(fields).toContain('rank_id');
    expect(fields).toContain('pns_status');
    expect(fields).toContain('birth_date');
  });

  it('requires work_hours_per_week (4..37) and contract dates for PPPK Paruh Waktu', () => {
    const invalid = employeeFormSchema.safeParse({
      ...basePayload,
      category: 'pppk_paruh_waktu',
      nip: '199606152025211041',
      work_hours_per_week: 42,
    });
    expect(invalid.success).toBe(false);
    const fields = invalid.error.issues.map((i) => i.path[0]);
    expect(fields).toContain('work_hours_per_week');
    expect(fields).toContain('contract_start_date');

    const valid = employeeFormSchema.safeParse({
      ...basePayload,
      category: 'pppk_paruh_waktu',
      nip: '199606152025211041',
      contract_start_date: '2026-01-01',
      contract_end_date: '2026-12-31',
      work_hours_per_week: 24,
    });
    expect(valid.success).toBe(true);
  });

  it('validates BLUD Tetap vs Kontrak without requiring 18-digit BKN NIP', () => {
    const tetap = employeeFormSchema.safeParse({
      ...basePayload,
      category: 'blud',
      employee_number: 'BLUD-2026-0001',
      blud_employment_type: 'tetap_blud',
      funding_source: 'pendapatan_blud',
      service_incentive: 3500000,
    });
    expect(tetap.success).toBe(true);

    const kontrakMissingEnd = employeeFormSchema.safeParse({
      ...basePayload,
      category: 'blud',
      employee_number: 'BLUD-2026-0002',
      blud_employment_type: 'kontrak_blud',
      funding_source: 'pendapatan_blud',
    });
    expect(kontrakMissingEnd.success).toBe(false);
    expect(kontrakMissingEnd.error.issues.map((i) => i.path[0])).toContain(
      'contract_end_date',
    );
  });
});
