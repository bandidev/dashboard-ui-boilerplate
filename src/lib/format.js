/**
 * Indonesian & Enterprise formatting utilities for SIMPEG, Perencanaan, Keuangan, and Sekretariat.
 */

const DEFAULT_LOCALE = 'id-ID';

/**
 * Formats numbers as Indonesian Rupiah (or any ISO currency).
 * Supports accounting mode where negative values render in parentheses: `(Rp 500.000)`.
 */
export function formatCurrency(
  value,
  {
    locale = DEFAULT_LOCALE,
    currency = 'IDR',
    minimumFractionDigits = 0,
    maximumFractionDigits = 0,
    accounting = false,
    compact = false,
    fallback = 'Rp 0',
  } = {},
) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;

  const isNegative = num < 0;
  const absVal = Math.abs(num);

  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: compact ? 'compact' : 'standard',
    minimumFractionDigits,
    maximumFractionDigits,
  })
    .format(absVal)
    .replace(/\u00A0/g, ' ');

  if (!isNegative) return formatted;
  return accounting ? `(${formatted})` : `-${formatted}`;
}

export function formatNumber(
  value,
  {
    locale = DEFAULT_LOCALE,
    minimumFractionDigits = 0,
    maximumFractionDigits = 2,
    fallback = '0',
  } = {},
) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(num);
}

export function formatPercent(
  value,
  { locale = DEFAULT_LOCALE, decimals = 1, isRatio = false, fallback = '0%' } = {},
) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;

  const ratio = isRatio ? num : num / 100;
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(ratio);
}

export function formatDate(
  value,
  { locale = DEFAULT_LOCALE, style = 'medium', fallback = '-' } = {},
) {
  if (!value) return fallback;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;

  const presets = {
    short: { day: '2-digit', month: '2-digit', year: 'numeric' },
    medium: { day: '2-digit', month: 'short', year: 'numeric' },
    long: { day: 'numeric', month: 'long', year: 'numeric' },
    full: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  };

  return new Intl.DateTimeFormat(locale, presets[style] || presets.medium).format(
    date,
  );
}

export function formatDateTime(
  value,
  { locale = DEFAULT_LOCALE, fallback = '-' } = {},
) {
  if (!value) return fallback;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;

  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/**
 * Formats an 18-digit Indonesian ASN NIP: `19900115 201503 1 002`.
 */
export function formatNip(value, fallback = '-') {
  if (!value) return fallback;
  const digits = String(value).replace(/\D/g, '');
  if (digits.length !== 18) return String(value);
  return `${digits.slice(0, 8)} ${digits.slice(8, 14)} ${digits.slice(14, 15)} ${digits.slice(15, 18)}`;
}

/**
 * Formats a 15-digit or 16-digit Indonesian NPWP.
 */
export function formatNpwp(value, fallback = '-') {
  if (!value) return fallback;
  const digits = String(value).replace(/\D/g, '');
  if (digits.length === 15) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}.${digits.slice(8, 9)}-${digits.slice(9, 12)}.${digits.slice(12, 15)}`;
  }
  if (digits.length === 16) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)} ${digits.slice(12, 16)}`;
  }
  return String(value);
}

export function formatFileSize(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(num) / Math.log(1024)), units.length - 1);
  const val = num / 1024 ** idx;
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

/**
 * Generates an Excel-compatible UTF-8 BOM CSV file on the client side.
 * `columns`: `[{ header: 'Kode', accessor: (row) => row.code }]` or `[{ header, key }]`.
 */
export function exportToCsv(rows, columns, filename = 'export.csv') {
  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = columns.map((col) => escapeCell(col.header)).join(',');
  const dataLines = (rows || []).map((row) =>
    columns
      .map((col) => {
        const raw =
          typeof col.accessor === 'function' ? col.accessor(row) : row?.[col.key];
        return escapeCell(raw);
      })
      .join(','),
  );

  // Prefix UTF-8 BOM so Microsoft Excel preserves Indonesian characters & separators
  const csvContent = `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }

  return csvContent;
}
