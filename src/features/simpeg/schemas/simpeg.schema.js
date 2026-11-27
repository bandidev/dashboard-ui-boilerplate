import { z } from 'zod';

export const EMPLOYEE_CATEGORY_OPTIONS = [
  {
    value: 'pns',
    label: 'ASN — PNS',
    shortLabel: 'PNS',
    group: 'ASN',
    variant: 'primary',
    barColor: 'bg-blue-500',
    dotColor: 'opacity-100 bg-blue-500 size-2',
    description: 'NIP 18 digit, Golongan I/a–IV/e, KGB, KP & Pensiun BUP',
  },
  {
    value: 'pppk',
    label: 'ASN — PPPK Penuh Waktu',
    shortLabel: 'PPPK',
    group: 'ASN',
    variant: 'success',
    barColor: 'bg-green-500',
    dotColor: 'opacity-100 bg-green-500 size-2',
    description: 'NI PPPK 18 digit, Golongan I–XVII, Perjanjian Kerja 1–5 thn',
  },
  {
    value: 'pppk_paruh_waktu',
    label: 'ASN — PPPK Paruh Waktu',
    shortLabel: 'PPPK Paruh Waktu',
    group: 'ASN',
    variant: 'warning',
    barColor: 'bg-yellow-500',
    dotColor: 'opacity-100 bg-yellow-500 size-2',
    description: 'KepmenPANRB 16/2025, Kontrak 1 thn, Jam Kerja/Minggu & Transisi',
  },
  {
    value: 'blud',
    label: 'Non-ASN — Pegawai BLUD',
    shortLabel: 'BLUD',
    group: 'Non-ASN',
    variant: 'info',
    barColor: 'bg-violet-500',
    dotColor: 'opacity-100 bg-violet-500 size-2',
    description: 'Permendagri 79/2018, Tetap/Kontrak BLUD, Pendapatan BLUD & Jaspel',
  },
];

export const CATEGORY_META = Object.fromEntries(
  EMPLOYEE_CATEGORY_OPTIONS.map((opt) => [opt.value, opt]),
);

export const EMPLOYMENT_STATUS_OPTIONS = [
  { value: 'aktif', label: 'Aktif', variant: 'success' },
  { value: 'cuti', label: 'Cuti', variant: 'info' },
  { value: 'tugas_belajar', label: 'Tugas Belajar', variant: 'primary' },
  { value: 'pensiun', label: 'Pensiun', variant: 'secondary' },
  { value: 'diberhentikan', label: 'Diberhentikan', variant: 'destructive' },
  { value: 'nonaktif', label: 'Nonaktif', variant: 'destructive' },
];

export const STATUS_META = Object.fromEntries(
  EMPLOYMENT_STATUS_OPTIONS.map((opt) => [opt.value, opt]),
);

export const POSITION_TYPE_OPTIONS = [
  { value: 'struktural', label: 'Struktural (JPT / Adm / Pengawas)' },
  { value: 'fungsional', label: 'Fungsional (JF)' },
  { value: 'pelaksana', label: 'Pelaksana' },
  { value: 'operasional_pw', label: 'Operasional Paruh Waktu' },
  { value: 'profesional_blud', label: 'Profesional / Layanan BLUD' },
];

export const BLUD_TYPE_OPTIONS = [
  { value: 'tetap_blud', label: 'Pegawai Tetap BLUD' },
  { value: 'kontrak_blud', label: 'Pegawai Kontrak / PKWT BLUD' },
];

export const TRANSITION_STATUS_OPTIONS = [
  { value: 'none', label: 'Belum Diusulkan', variant: 'secondary' },
  { value: 'eligible', label: 'Memenuhi Syarat PPPK', variant: 'info' },
  { value: 'proposed', label: 'Diusulkan ke PPPK Penuh', variant: 'warning' },
  { value: 'approved', label: 'Diangkat PPPK Penuh', variant: 'success' },
];

export const CAREER_RECORD_TYPES = [
  { value: 'pangkat', label: 'Kenaikan Pangkat / Golongan', variant: 'primary' },
  { value: 'jabatan', label: 'Pelantikan / Jabatan', variant: 'info' },
  { value: 'mutasi', label: 'Mutasi Unit Kerja (OPD)', variant: 'warning' },
  { value: 'kgb', label: 'Kenaikan Gaji Berkala (KGB)', variant: 'success' },
  { value: 'transisi_kategori', label: 'Transisi Kategori Kepegawaian', variant: 'success' },
];

export const EDUCATION_ENTRY_TYPES = [
  { value: 'pendidikan', label: 'Pendidikan Formal' },
  { value: 'diklat', label: 'Diklat / Pelatihan' },
  { value: 'sertifikasi_str', label: 'Sertifikasi / STR / SIP' },
];

export const EDUCATION_LEVELS = [
  'SMA',
  'D3',
  'D4',
  'S1',
  'S2',
  'S3',
  'Profesi',
  'Diklat',
  'STR/SIP',
];

export const EVALUATION_GRADES = [
  'Sangat Baik',
  'Baik',
  'Cukup',
  'Butuh Perbaikan',
];

/**
 * Formats 18-digit Indonesian NIP / NI PPPK as `YYYYMMDD YYYYMM G NNN`.
 */
export function formatNip(value) {
  if (!value) return '-';
  const clean = String(value).replace(/\s+/g, '');
  if (/^\d{18}$/.test(clean)) {
    return `${clean.slice(0, 8)} ${clean.slice(8, 14)} ${clean.slice(14, 15)} ${clean.slice(15)}`;
  }
  return clean;
}

/**
 * Estimates retirement date (1st of month after birth_date + bup_age years).
 */
export function estimateRetirementDate(birthDateStr, bupAge = 58) {
  if (!birthDateStr) return null;
  const parsed = new Date(`${birthDateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const next = new Date(
    parsed.getFullYear() + Number(bupAge || 58),
    parsed.getMonth() + 1,
    1,
  );
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

const optionalNum = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().nullable().optional(),
);

const moneyField = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? 0 : Number(v)),
  z.number().min(0, 'Nominal tidak boleh negatif.'),
);

export const employeeFormSchema = z
  .object({
    category: z.enum(['pns', 'pppk', 'pppk_paruh_waktu', 'blud']),
    org_unit_id: z.coerce.number().int().positive('Perangkat Daerah (OPD) wajib dipilih.'),

    nip: z.string().trim().optional().nullable(),
    employee_number: z.string().trim().optional().nullable(),
    nik: z
      .string()
      .trim()
      .optional()
      .nullable()
      .refine((v) => !v || /^\d{16}$/.test(v), 'NIK harus terdiri dari 16 digit angka.'),
    full_name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(160),
    front_title: z.string().trim().max(40).optional().nullable(),
    back_title: z.string().trim().max(60).optional().nullable(),
    gender: z.enum(['L', 'P']),
    birth_place: z.string().trim().max(80).optional().nullable(),
    birth_date: z.string().trim().optional().nullable(),
    email: z.string().trim().email('Format email dinas tidak valid.'),
    phone: z.string().trim().max(30).optional().nullable(),
    address: z.string().trim().max(500).optional().nullable(),

    employment_status: z.enum([
      'aktif',
      'cuti',
      'tugas_belajar',
      'pensiun',
      'diberhentikan',
      'nonaktif',
    ]),
    join_date: z.string().trim().min(1, 'TMT masuk wajib diisi.'),
    rank_id: optionalNum,
    position_id: optionalNum,
    position_title: z.string().trim().min(2, 'Nama jabatan wajib diisi.').max(160),
    position_type: z.enum([
      'struktural',
      'fungsional',
      'pelaksana',
      'operasional_pw',
      'profesional_blud',
    ]),
    echelon: z.string().trim().max(20).optional().nullable(),
    job_class: optionalNum,
    work_unit_detail: z.string().trim().max(160).optional().nullable(),

    // Khusus PNS
    pns_status: z.enum(['pns', 'cpns']).optional().nullable(),
    tmt_cpns: z.string().trim().optional().nullable(),
    tmt_pns: z.string().trim().optional().nullable(),
    tmt_rank: z.string().trim().optional().nullable(),
    tmt_position: z.string().trim().optional().nullable(),
    mkg_years: z.coerce.number().int().min(0).max(50).optional().default(0),
    mkg_months: z.coerce.number().int().min(0).max(11).optional().default(0),
    next_kgb_date: z.string().trim().optional().nullable(),
    next_promotion_date: z.string().trim().optional().nullable(),
    bup_age: z.coerce.number().int().optional().default(58),
    karpeg_number: z.string().trim().max(60).optional().nullable(),

    // Khusus PPPK, PPPK Paruh Waktu & BLUD
    contract_number: z.string().trim().max(100).optional().nullable(),
    contract_start_date: z.string().trim().optional().nullable(),
    contract_end_date: z.string().trim().optional().nullable(),
    work_hours_per_week: optionalNum,
    work_schedule_note: z.string().trim().max(160).optional().nullable(),
    transition_status: z
      .enum(['none', 'eligible', 'proposed', 'approved'])
      .optional()
      .nullable(),
    blud_employment_type: z
      .enum(['tetap_blud', 'kontrak_blud'])
      .optional()
      .nullable(),
    funding_source: z.enum(['apbd', 'pendapatan_blud']).optional().default('apbd'),
    credential_number: z.string().trim().max(100).optional().nullable(),
    credential_expires_at: z.string().trim().optional().nullable(),

    // Remunerasi & Cuti
    base_salary: moneyField,
    allowance_amount: moneyField,
    service_incentive: moneyField,
    annual_leave_quota: z.coerce.number().int().min(0).max(30).optional().default(12),
    notes: z.string().trim().max(1000).optional().nullable(),

    // Akun login otomatis (saat create)
    account_role_id: optionalNum,
    account_password: z
      .string()
      .optional()
      .nullable()
      .refine(
        (v) => !v || v.length >= 8,
        'Kata sandi awal minimal 8 karakter (atau kosongkan untuk generate otomatis).',
      ),
  })
  .superRefine((data, ctx) => {
    const isAsn = ['pns', 'pppk', 'pppk_paruh_waktu'].includes(data.category);

    if (isAsn) {
      if (!data.nip || !/^\d{18}$/.test(data.nip)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['nip'],
          message: 'NIP / NI PPPK harus terdiri dari tepat 18 digit angka.',
        });
      }
    }

    if (data.category === 'pns') {
      if (!data.rank_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rank_id'],
          message: 'Pangkat / Golongan PNS (I/a–IV/e) wajib dipilih.',
        });
      }
      if (!data.pns_status) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pns_status'],
          message: 'Status CPNS / PNS wajib dipilih.',
        });
      }
      if (!data.birth_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['birth_date'],
          message: 'Tanggal lahir wajib diisi untuk perhitungan BUP pensiun PNS.',
        });
      }
    }

    if (data.category === 'pppk') {
      if (!data.rank_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rank_id'],
          message: 'Golongan PPPK (I–XVII) wajib dipilih.',
        });
      }
      if (!data.contract_start_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contract_start_date'],
          message: 'Tanggal mulai perjanjian kerja wajib diisi.',
        });
      }
      if (!data.contract_end_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contract_end_date'],
          message: 'Tanggal berakhir perjanjian kerja wajib diisi.',
        });
      }
    }

    if (data.category === 'pppk_paruh_waktu') {
      if (!data.contract_start_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contract_start_date'],
          message: 'Tanggal mulai kontrak tahunan wajib diisi.',
        });
      }
      if (!data.contract_end_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contract_end_date'],
          message: 'Tanggal berakhir kontrak tahunan wajib diisi.',
        });
      }
      if (
        !data.work_hours_per_week ||
        data.work_hours_per_week < 4 ||
        data.work_hours_per_week > 37
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['work_hours_per_week'],
          message: 'Jam kerja paruh waktu harus antara 4 hingga 37 jam/minggu.',
        });
      }
    }

    if (data.category === 'blud') {
      if (!data.employee_number) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['employee_number'],
          message: 'Nomor Induk Pegawai BLUD wajib diisi.',
        });
      }
      if (!data.blud_employment_type) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['blud_employment_type'],
          message: 'Jenis kepegawaian BLUD (Tetap / Kontrak) wajib dipilih.',
        });
      }
      if (data.blud_employment_type === 'kontrak_blud') {
        if (!data.contract_start_date) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['contract_start_date'],
            message: 'Tanggal mulai PKWT BLUD wajib diisi.',
          });
        }
        if (!data.contract_end_date) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['contract_end_date'],
            message: 'Tanggal berakhir PKWT BLUD wajib diisi.',
          });
        }
      }
    }

    if (
      data.contract_start_date &&
      data.contract_end_date &&
      data.contract_end_date <= data.contract_start_date
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contract_end_date'],
        message: 'Tanggal berakhir kontrak harus setelah tanggal mulai.',
      });
    }
  });

export const careerRecordSchema = z.object({
  record_type: z.enum(['pangkat', 'jabatan', 'mutasi', 'kgb']),
  sk_number: z.string().trim().min(3, 'Nomor SK wajib diisi.').max(100),
  sk_date: z.string().trim().min(1, 'Tanggal SK wajib diisi.'),
  tmt_date: z.string().trim().min(1, 'Tanggal TMT wajib diisi.'),
  rank_id: optionalNum,
  position_title: z.string().trim().max(160).optional().nullable(),
  org_unit_id: optionalNum,
  base_salary: optionalNum,
  apply_to_profile: z.boolean().default(true),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const contractRenewalSchema = z
  .object({
    contract_number: z.string().trim().min(3, 'Nomor kontrak baru wajib diisi.').max(100),
    start_date: z.string().trim().min(1, 'Tanggal mulai wajib diisi.'),
    end_date: z.string().trim().min(1, 'Tanggal berakhir wajib diisi.'),
    work_hours_per_week: optionalNum,
    base_salary: optionalNum,
    evaluation_score: optionalNum,
    evaluation_grade: z.enum(['Sangat Baik', 'Baik', 'Cukup', 'Butuh Perbaikan']).default('Baik'),
    notes: z.string().trim().max(1000).optional().nullable(),
  })
  .refine((d) => d.end_date > d.start_date, {
    path: ['end_date'],
    message: 'Tanggal berakhir kontrak harus setelah tanggal mulai.',
  });

export const educationRecordSchema = z.object({
  entry_type: z.enum(['pendidikan', 'diklat', 'sertifikasi_str']),
  level: z.string().trim().min(1, 'Jenjang / jenis wajib diisi.').max(30),
  institution: z.string().trim().min(2, 'Institusi / penerbit wajib diisi.').max(160),
  major: z.string().trim().max(160).optional().nullable(),
  graduation_year: optionalNum,
  certificate_number: z.string().trim().max(100).optional().nullable(),
  expires_at: z.string().trim().optional().nullable(),
  is_highest: z.boolean().default(false),
});

export const categoryTransitionSchema = z
  .object({
    target_category: z.enum(['pppk', 'blud_tetap']),
    sk_number: z.string().trim().min(3, 'Nomor SK pengangkatan wajib diisi.').max(100),
    sk_date: z.string().trim().min(1, 'Tanggal SK wajib diisi.'),
    tmt_date: z.string().trim().min(1, 'Tanggal TMT wajib diisi.'),
    rank_id: optionalNum,
    contract_end_date: z.string().trim().optional().nullable(),
    base_salary: moneyField,
    allowance_amount: moneyField,
    service_incentive: moneyField,
    notes: z.string().trim().max(1000).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.target_category === 'pppk') {
      if (!data.rank_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rank_id'],
          message: 'Golongan PPPK (I–XVII) wajib dipilih.',
        });
      }
      if (!data.contract_end_date || data.contract_end_date <= data.tmt_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contract_end_date'],
          message: 'Tanggal berakhir kontrak PPPK wajib setelah TMT.',
        });
      }
    }
  });
