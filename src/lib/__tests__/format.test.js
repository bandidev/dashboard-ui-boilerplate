import { describe, expect, it } from 'vitest';
import {
  exportToCsv,
  formatCurrency,
  formatFileSize,
  formatNip,
  formatNpwp,
  formatPercent,
} from '../format';

describe('Indonesian enterprise formatters', () => {
  it('formats IDR currency including accounting negative mode', () => {
    expect(formatCurrency(1250000)).toBe('Rp 1.250.000');
    expect(formatCurrency(-500000, { accounting: true })).toBe('(Rp 500.000)');
    expect(formatCurrency(-500000)).toBe('-Rp 500.000');
    expect(formatCurrency(null)).toBe('Rp 0');
  });

  it('formats ASN 18-digit NIP and 15-digit NPWP', () => {
    expect(formatNip('199001152015031002')).toBe('19900115 201503 1 002');
    expect(formatNip('12345')).toBe('12345');
    expect(formatNpwp('012345678901000')).toBe('01.234.567.8-901.000');
  });

  it('formats percentages and file sizes', () => {
    expect(formatPercent(92.5, { decimals: 1 })).toContain('92,5');
    expect(formatFileSize(1536)).toBe('1.5 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.0 MB');
  });

  it('exports UTF-8 BOM CSV with proper quoting', () => {
    const csv = exportToCsv(
      [{ code: 'KEU/01', title: 'Belanja "ATK", Kertas', amount: 500000 }],
      [
        { header: 'Kode', key: 'code' },
        { header: 'Judul', key: 'title' },
        { header: 'Nominal', accessor: (r) => r.amount },
      ],
      'test.csv',
    );
    expect(csv.startsWith('\uFEFFKode,Judul,Nominal')).toBe(true);
    expect(csv).toContain('"Belanja ""ATK"", Kertas"');
  });
});
