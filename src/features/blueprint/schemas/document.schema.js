import { z } from 'zod';

export const MODULE_OPTIONS = [
  { value: 'simpeg', label: 'SIMPEG / HRIS', description: 'Kepegawaian, SK, Cuti, Mutasi' },
  { value: 'perencanaan', label: 'Perencanaan', description: 'Renstra, RKPD, RKA' },
  { value: 'keuangan', label: 'Penatausahaan / Keuangan', description: 'Anggaran, SPP/SPM, SPJ, Akuntansi' },
  { value: 'sekretariat', label: 'Sekretariat', description: 'Notulen, SPPD, Agenda Rapat' },
];

export const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft', variant: 'secondary' },
  { value: 'submitted', label: 'Diajukan', variant: 'primary' },
  { value: 'verified', label: 'Terverifikasi', variant: 'info' },
  { value: 'approved', label: 'Disetujui', variant: 'success' },
  { value: 'rejected', label: 'Ditolak', variant: 'destructive' },
];

export const documentSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Kode dokumen minimal 3 karakter.')
    .max(64, 'Kode dokumen maksimal 64 karakter.'),
  title: z
    .string()
    .trim()
    .min(5, 'Judul dokumen minimal 5 karakter.')
    .max(255, 'Judul dokumen maksimal 255 karakter.'),
  module: z.enum(['simpeg', 'perencanaan', 'keuangan', 'sekretariat'], {
    message: 'Pilih modul instansi yang valid.',
  }),
  fiscal_year: z.coerce
    .number()
    .int()
    .min(2020, 'Tahun anggaran minimal 2020.')
    .max(2050, 'Tahun anggaran maksimal 2050.'),
  org_unit_id: z.coerce
    .number({ message: 'Unit kerja / OPD wajib dipilih.' })
    .int()
    .positive('Unit kerja / OPD wajib dipilih.'),
  amount: z.coerce
    .number({ message: 'Nominal harus berupa angka.' })
    .min(0, 'Nominal anggaran tidak boleh negatif.'),
  document_date: z
    .string()
    .min(1, 'Tanggal dokumen wajib diisi.'),
  notes: z.string().max(2000, 'Catatan maksimal 2000 karakter.').optional().default(''),
});
