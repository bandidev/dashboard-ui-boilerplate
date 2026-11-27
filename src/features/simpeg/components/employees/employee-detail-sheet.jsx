import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowUpRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  LoaderCircleIcon,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Can, CurrencyInput, DatePicker, FormField } from '@/components/common';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge, BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import { toAbsoluteUrl } from '@/lib/helpers';
import { applyServerErrorsToForm } from '@/services/api-client';
import {
  useAddCareerMutation,
  useAddEducationMutation,
  useDeleteEducationMutation,
  useEmployeeDetailQuery,
  useRenewContractMutation,
  useSimpegReferencesQuery,
  useTransitionCategoryMutation,
} from '../../hooks/use-simpeg';
import {
  CAREER_RECORD_TYPES,
  CATEGORY_META,
  careerRecordSchema,
  categoryTransitionSchema,
  contractRenewalSchema,
  EDUCATION_ENTRY_TYPES,
  EDUCATION_LEVELS,
  educationRecordSchema,
  EVALUATION_GRADES,
  formatNip,
  STATUS_META,
  TRANSITION_STATUS_OPTIONS,
} from '../../schemas/simpeg.schema';

function KeyValRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-2 text-2sm">
      <span className="text-secondary-foreground shrink-0">{label}</span>
      <span className="font-medium text-foreground text-right truncate">
        {value || '-'}
      </span>
    </div>
  );
}

/**
 * Authentic Metronic 360° Profile Sheet modeled verbatim after
 * `store-inventory/pages/components/customer-details-sheet.jsx` (`1160px`)
 * + `customers/components/upload.jsx` + `customers/components/statistics1.jsx`.
 */
export function EmployeeDetailSheet({
  open,
  onOpenChange,
  employeeId,
  onEdit,
  onDelete,
}) {
  const { data: emp, isLoading } = useEmployeeDetailQuery(employeeId, {
    enabled: open && Boolean(employeeId),
  });
  const { data: refs } = useSimpegReferencesQuery();

  const [showCareerForm, setShowCareerForm] = useState(false);
  const [showContractForm, setShowContractForm] = useState(false);
  const [showTransitionForm, setShowTransitionForm] = useState(false);
  const [showEduForm, setShowEduForm] = useState(false);

  const addCareerMutation = useAddCareerMutation();
  const renewContractMutation = useRenewContractMutation();
  const addEduMutation = useAddEducationMutation();
  const deleteEduMutation = useDeleteEducationMutation();
  const transitionMutation = useTransitionCategoryMutation();

  const careerForm = useForm({
    resolver: zodResolver(careerRecordSchema),
    defaultValues: {
      record_type: 'kgb',
      sk_number: '',
      sk_date: '',
      tmt_date: '',
      rank_id: null,
      position_title: '',
      org_unit_id: null,
      base_salary: null,
      apply_to_profile: true,
      notes: '',
    },
  });

  const contractForm = useForm({
    resolver: zodResolver(contractRenewalSchema),
    defaultValues: {
      contract_number: '',
      start_date: '',
      end_date: '',
      work_hours_per_week: 24,
      base_salary: null,
      evaluation_score: 90,
      evaluation_grade: 'Baik',
      notes: '',
    },
  });

  const transitionForm = useForm({
    resolver: zodResolver(categoryTransitionSchema),
    defaultValues: {
      target_category: 'pppk',
      sk_number: '',
      sk_date: '',
      tmt_date: '',
      rank_id: null,
      contract_end_date: '',
      base_salary: 3203600,
      allowance_amount: 4500000,
      service_incentive: 0,
      notes: '',
    },
  });

  const eduForm = useForm({
    resolver: zodResolver(educationRecordSchema),
    defaultValues: {
      entry_type: 'pendidikan',
      level: 'S1',
      institution: '',
      major: '',
      graduation_year: new Date().getFullYear(),
      certificate_number: '',
      expires_at: '',
      is_highest: false,
    },
  });

  const catMeta = emp ? CATEGORY_META[emp.category] : null;
  const statusMeta = emp ? STATUS_META[emp.employment_status] : null;
  const initials = (emp?.full_name || 'PG')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const canTransitionToPppk = emp?.category === 'pppk_paruh_waktu';
  const canTransitionToBludTetap =
    emp?.category === 'blud' && emp?.blud_employment_type === 'kontrak_blud';

  const handleSaveCareer = async (values) => {
    try {
      await addCareerMutation.mutateAsync({
        employeeId: emp.id,
        payload: values,
      });
      careerForm.reset();
      setShowCareerForm(false);
    } catch (err) {
      applyServerErrorsToForm(err, careerForm.setError);
    }
  };

  const handleSaveContract = async (values) => {
    try {
      await renewContractMutation.mutateAsync({
        employeeId: emp.id,
        payload: {
          ...values,
          work_hours_per_week:
            emp.category === 'pppk_paruh_waktu'
              ? values.work_hours_per_week || emp.work_hours_per_week || 24
              : null,
        },
      });
      contractForm.reset();
      setShowContractForm(false);
    } catch (err) {
      applyServerErrorsToForm(err, contractForm.setError);
    }
  };

  const handleSaveTransition = async (values) => {
    try {
      await transitionMutation.mutateAsync({
        employeeId: emp.id,
        payload: values,
      });
      transitionForm.reset();
      setShowTransitionForm(false);
    } catch (err) {
      applyServerErrorsToForm(err, transitionForm.setError);
    }
  };

  const handleSaveEducation = async (values) => {
    try {
      await addEduMutation.mutateAsync({
        employeeId: emp.id,
        payload: {
          ...values,
          expires_at: values.expires_at || null,
        },
      });
      eduForm.reset();
      setShowEduForm(false);
    } catch (err) {
      applyServerErrorsToForm(err, eduForm.setError);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 w-[min(1160px,calc(100vw-2.5rem))] sm:max-w-none inset-5 border start-auto h-auto rounded-lg p-0 [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="border-b py-3.5 px-5 border-border">
          <SheetTitle className="font-medium">
            Profil Kepegawaian 360°
          </SheetTitle>
        </SheetHeader>

        <SheetBody className="p-0 grow">
          {/* Hero Strip (exact CustomerDetailsSheet pattern) */}
          <div className="flex justify-between flex-wrap gap-3 border-b border-border px-5 py-4">
            {isLoading || !emp ? (
              <div className="space-y-2">
                <Skeleton className="h-6 w-64" />
                <Skeleton className="h-4 w-96" />
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="lg:text-[22px] font-semibold text-foreground leading-none">
                    {emp.display_name}
                  </span>
                  <Badge
                    size="sm"
                    variant={catMeta?.variant || 'secondary'}
                    appearance="light"
                  >
                    {catMeta?.label || emp.category}
                  </Badge>
                  <Badge
                    size="sm"
                    variant={statusMeta?.variant || 'secondary'}
                    appearance="light"
                  >
                    {statusMeta?.label || emp.employment_status}
                  </Badge>
                </div>

                <div className="flex items-center flex-wrap gap-2 text-2sm">
                  <span className="font-normal text-muted-foreground">
                    {emp.category === 'blud' ? 'ID BLUD:' : 'NIP / NI:'}
                  </span>
                  <span className="font-medium text-foreground tabular-nums">
                    {formatNip(emp.identifier)}
                  </span>
                  <BadgeDot className="bg-muted-foreground size-1" />
                  <span className="font-normal text-muted-foreground">
                    OPD:
                  </span>
                  <span className="font-medium text-foreground">
                    {emp.org_unit?.name || '-'}
                  </span>
                  <BadgeDot className="bg-muted-foreground size-1" />
                  <span className="font-normal text-muted-foreground">
                    Jabatan:
                  </span>
                  <span className="font-medium text-foreground">
                    {emp.position_title}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <Button variant="outline" onClick={() => onOpenChange?.(false)}>
                Tutup
              </Button>
              {emp && (
                <Can
                  permission={[
                    'simpeg.employees.update',
                    'simpeg.employees.manage',
                  ]}
                  mode="any"
                >
                  <Button
                    variant="mono"
                    onClick={() => {
                      onOpenChange?.(false);
                      onEdit?.(emp);
                    }}
                  >
                    <Pencil className="size-3.5" />
                    Ubah Data
                  </Button>
                </Can>
              )}
            </div>
          </div>

          <ScrollArea
            className="flex flex-col h-[calc(100dvh-15.8rem)] mx-1.5"
            viewportClassName="[&>div]:h-full [&>div>div]:h-full"
          >
            {isLoading || !emp ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-64 w-full" />
              </div>
            ) : (
              <div className="flex flex-wrap md:flex-nowrap px-3.5 grow">
                {/* Left Column 260-280px (exact CustomerDetailsSheet + Upload sidebar pattern) */}
                <div className="w-full shrink-0 md:w-[250px] lg:w-[280px] py-5 md:pe-5 space-y-5">
                  <div className="w-full h-[210px] bg-accent/70 border border-border rounded-lg flex flex-col items-center justify-center gap-3 p-4">
                    <Avatar className="size-24 border-2 border-background shadow-sm">
                      <AvatarImage
                        src={toAbsoluteUrl(emp.avatar_url)}
                        alt={emp.display_name}
                      />
                      <AvatarFallback className="text-xl font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-center">
                      <p className="text-sm font-medium text-foreground">
                        {emp.rank
                          ? emp.rank.label
                          : emp.category === 'blud'
                            ? emp.blud_employment_type === 'tetap_blud'
                              ? 'Pegawai Tetap BLUD'
                              : 'Pegawai Kontrak BLUD'
                            : `${emp.work_hours_per_week || 0} Jam / Minggu`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {emp.work_unit_detail || emp.org_unit?.short_name}
                      </p>
                    </div>
                  </div>

                  <div>
                    {[
                      { label: 'Email Dinas', value: emp.email },
                      { label: 'No. HP', value: emp.phone || '-' },
                      {
                        label: 'TMT Masuk',
                        value: formatDate(emp.join_date),
                      },
                      {
                        label: 'Masa Kerja',
                        value: emp.tenure?.label || '-',
                      },
                      {
                        label: 'Sumber Dana',
                        value:
                          emp.funding_source === 'pendapatan_blud'
                            ? 'Pendapatan BLUD'
                            : 'APBD',
                      },
                      {
                        label: 'Akun Login',
                        value: emp.user_account ? (
                          <Badge
                            size="sm"
                            variant={
                              emp.user_account.is_active
                                ? 'success'
                                : 'destructive'
                            }
                            appearance="light"
                          >
                            {emp.user_account.is_active ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        ) : (
                          'Belum Tertaut'
                        ),
                      },
                    ].map((row, index, arr) => (
                      <div key={row.label}>
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-xs font-normal text-secondary-foreground/80 shrink-0">
                            {row.label}
                          </span>
                          <span className="text-2sm font-normal text-foreground text-right truncate">
                            {row.value}
                          </span>
                        </div>
                        {index < arr.length - 1 && (
                          <Separator className="my-2.5" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Column: Boxed 5-Tab 360° View */}
                <div className="grow md:border-s border-border space-y-5 py-5 md:ps-5 min-w-0">
                  <Tabs
                    defaultValue="overview"
                    className="w-auto text-sm text-muted-foreground"
                  >
                    <TabsList className="inline-flex w-auto grow-0 border border-border/80 bg-muted/80 mb-3 flex-wrap h-auto">
                      <TabsTrigger value="overview">Ringkasan</TabsTrigger>
                      <TabsTrigger value="careers">
                        Pangkat &amp; Jabatan ({emp.careers?.length || 0})
                      </TabsTrigger>
                      <TabsTrigger value="contracts">
                        {emp.category === 'pns'
                          ? 'KGB & Pensiun BUP'
                          : `Kontrak & Transisi (${emp.contracts?.length || 0})`}
                      </TabsTrigger>
                      <TabsTrigger value="educations">
                        Pendidikan &amp; STR ({emp.educations?.length || 0})
                      </TabsTrigger>
                      <TabsTrigger value="activity">
                        Aktivitas &amp; Akun
                      </TabsTrigger>
                    </TabsList>

                    {/* TAB 1: RINGKASAN (exact Statistics1 + 2-col inner cards) */}
                    <TabsContent value="overview" className="space-y-5">
                      <Card className="rounded-md bg-accent/70 p-1 shadow-none">
                        <CardContent className="rounded-md p-0 bg-background border border-border">
                          <div className="grid sm:grid-cols-2 md:grid-cols-4">
                            {[
                              {
                                value: emp.tenure?.label || '0 thn',
                                label: 'Masa Kerja Instansi',
                                badge:
                                  emp.category === 'pns'
                                    ? `MKG ${emp.mkg_years} thn`
                                    : emp.contract_status?.label || 'Aktif',
                                variant: 'primary',
                              },
                              {
                                value: formatCurrency(emp.total_remuneration, {
                                  compact: true,
                                }),
                                label: 'Remunerasi / Bulan',
                                badge:
                                  emp.funding_source === 'pendapatan_blud'
                                    ? 'BLUD'
                                    : 'APBD',
                                variant: 'success',
                              },
                              {
                                value: `${emp.annual_leave_remaining} hr`,
                                label: 'Sisa Cuti Tahunan',
                                badge: `Kuota ${emp.annual_leave_quota} hr`,
                                variant: 'info',
                              },
                              {
                                value: `${emp.profile_completeness}%`,
                                label: 'Kelengkapan Profil',
                                badge:
                                  emp.profile_completeness >= 85
                                    ? 'Lengkap'
                                    : 'Perlu Lengkapi',
                                variant:
                                  emp.profile_completeness >= 85
                                    ? 'success'
                                    : 'warning',
                              },
                            ].map((stat, idx) => (
                              <div
                                key={stat.label}
                                className={`flex flex-col justify-between gap-4 p-4 pb-3.5 ${
                                  idx > 0 ? 'md:border-s border-border' : ''
                                }`}
                              >
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-xl font-semibold text-foreground tabular-nums">
                                    {stat.value}
                                  </span>
                                  <span className="text-xs font-normal text-secondary-foreground/70">
                                    {stat.label}
                                  </span>
                                </div>
                                <Badge
                                  variant={stat.variant}
                                  size="sm"
                                  appearance="light"
                                  className="w-fit"
                                >
                                  {stat.badge}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      <div className="grid lg:grid-cols-2 gap-5 items-stretch">
                        <Card className="rounded-md">
                          <CardHeader className="min-h-[38px] bg-accent/50">
                            <CardTitle className="text-2sm">
                              Data Pribadi &amp; Kontak
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-4 space-y-2.5">
                            <KeyValRow label="Nama Lengkap" value={emp.display_name} />
                            <Separator />
                            <KeyValRow label="NIK (KTP)" value={emp.nik || '-'} />
                            <Separator />
                            <KeyValRow
                              label="Jenis Kelamin"
                              value={emp.gender === 'P' ? 'Perempuan' : 'Laki-laki'}
                            />
                            <Separator />
                            <KeyValRow
                              label="Tempat, Tgl Lahir"
                              value={`${emp.birth_place || '-'}, ${formatDate(emp.birth_date)}`}
                            />
                            <Separator />
                            <KeyValRow label="Alamat" value={emp.address || '-'} />
                          </CardContent>
                        </Card>

                        <Card className="rounded-md">
                          <CardHeader className="min-h-[38px] bg-accent/50">
                            <CardTitle className="text-2sm">
                              Rincian Kategori ({catMeta?.shortLabel})
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-4 space-y-2.5">
                            {emp.category === 'pns' && (
                              <>
                                <KeyValRow
                                  label="Status PNS"
                                  value={
                                    emp.pns_status === 'cpns' ? 'CPNS' : 'PNS Tetap'
                                  }
                                />
                                <Separator />
                                <KeyValRow
                                  label="Pangkat / Golongan"
                                  value={emp.rank?.label}
                                />
                                <Separator />
                                <KeyValRow
                                  label="Eselon / Kelas"
                                  value={`${emp.echelon || 'Non-Eselon'} • Kelas ${emp.job_class || '-'}`}
                                />
                                <Separator />
                                <KeyValRow
                                  label="Jadwal KGB / KP"
                                  value={`${formatDate(emp.next_kgb_date)} / ${formatDate(emp.next_promotion_date)}`}
                                />
                                <Separator />
                                <KeyValRow
                                  label={`Pensiun BUP (${emp.bup_age} thn)`}
                                  value={formatDate(emp.retirement_date)}
                                />
                              </>
                            )}

                            {emp.category === 'pppk' && (
                              <>
                                <KeyValRow
                                  label="Golongan PPPK"
                                  value={emp.rank?.label}
                                />
                                <Separator />
                                <KeyValRow
                                  label="No. Perjanjian Kerja"
                                  value={emp.contract_number}
                                />
                                <Separator />
                                <KeyValRow
                                  label="Periode Kontrak"
                                  value={`${formatDate(emp.contract_start_date)} – ${formatDate(emp.contract_end_date)}`}
                                />
                                <Separator />
                                <KeyValRow
                                  label="Jadwal KGB PPPK"
                                  value={formatDate(emp.next_kgb_date)}
                                />
                                <Separator />
                                <KeyValRow
                                  label="Gaji + TPP"
                                  value={`${formatCurrency(emp.base_salary)} + ${formatCurrency(emp.allowance_amount)}`}
                                />
                              </>
                            )}

                            {emp.category === 'pppk_paruh_waktu' && (
                              <>
                                <KeyValRow
                                  label="Jam Kerja Paruh Waktu"
                                  value={`${emp.work_hours_per_week || 0} jam / minggu`}
                                />
                                <Separator />
                                <KeyValRow
                                  label="Jadwal Kerja"
                                  value={emp.work_schedule_note || '-'}
                                />
                                <Separator />
                                <KeyValRow
                                  label="Kontrak Tahunan"
                                  value={`${formatDate(emp.contract_start_date)} – ${formatDate(emp.contract_end_date)}`}
                                />
                                <Separator />
                                <KeyValRow
                                  label="Status Transisi PPPK"
                                  value={
                                    TRANSITION_STATUS_OPTIONS.find(
                                      (t) => t.value === emp.transition_status,
                                    )?.label || 'Belum Diusulkan'
                                  }
                                />
                                <Separator />
                                <KeyValRow
                                  label="Upah + Tunjangan"
                                  value={`${formatCurrency(emp.base_salary)} + ${formatCurrency(emp.allowance_amount)}`}
                                />
                              </>
                            )}

                            {emp.category === 'blud' && (
                              <>
                                <KeyValRow
                                  label="Jenis BLUD"
                                  value={
                                    emp.blud_employment_type === 'tetap_blud'
                                      ? 'Pegawai Tetap BLUD'
                                      : 'Pegawai Kontrak / PKWT BLUD'
                                  }
                                />
                                <Separator />
                                <KeyValRow
                                  label="Sumber Pembiayaan"
                                  value="Pendapatan Operasional BLUD"
                                />
                                <Separator />
                                <KeyValRow
                                  label="Gaji + Tunjangan"
                                  value={`${formatCurrency(emp.base_salary)} + ${formatCurrency(emp.allowance_amount)}`}
                                />
                                <Separator />
                                <KeyValRow
                                  label="Jasa Pelayanan BLUD"
                                  value={formatCurrency(emp.service_incentive)}
                                />
                                <Separator />
                                <KeyValRow
                                  label="STR / SIP"
                                  value={
                                    emp.credential_number
                                      ? `${emp.credential_number} (s.d. ${formatDate(emp.credential_expires_at)})`
                                      : '-'
                                  }
                                />
                              </>
                            )}
                          </CardContent>
                        </Card>
                      </div>
                    </TabsContent>

                    {/* TAB 2: PANGKAT & JABATAN */}
                    <TabsContent value="careers" className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-foreground">
                          Riwayat SK Pangkat, Jabatan, Mutasi &amp; KGB
                        </span>
                        <Can
                          permission={[
                            'simpeg.employees.update',
                            'simpeg.employees.manage',
                          ]}
                          mode="any"
                        >
                          <Button
                            size="sm"
                            variant={showCareerForm ? 'outline' : 'mono'}
                            onClick={() => setShowCareerForm((v) => !v)}
                          >
                            <Plus className="size-3.5" />
                            {showCareerForm ? 'Tutup Form' : 'Catat SK Baru'}
                          </Button>
                        </Can>
                      </div>

                      {showCareerForm && (
                        <Card className="rounded-md">
                          <CardHeader className="min-h-[38px] bg-accent/50">
                            <CardTitle className="text-2sm">
                              Tambah Riwayat SK Karier
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-4">
                            <form
                              onSubmit={careerForm.handleSubmit(handleSaveCareer)}
                              className="space-y-3"
                            >
                              <div className="grid sm:grid-cols-3 gap-3">
                                <FormField
                                  label="Jenis SK"
                                  required
                                  error={
                                    careerForm.formState.errors.record_type
                                      ?.message
                                  }
                                >
                                  <Controller
                                    control={careerForm.control}
                                    name="record_type"
                                    render={({ field }) => (
                                      <Select
                                        value={field.value}
                                        onValueChange={field.onChange}
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {CAREER_RECORD_TYPES.filter(
                                            (t) =>
                                              t.value !== 'transisi_kategori',
                                          ).map((t) => (
                                            <SelectItem
                                              key={t.value}
                                              value={t.value}
                                            >
                                              {t.label}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )}
                                  />
                                </FormField>
                                <FormField
                                  label="Nomor SK"
                                  required
                                  error={
                                    careerForm.formState.errors.sk_number
                                      ?.message
                                  }
                                >
                                  <Input
                                    placeholder="SK-KGB/2026/001"
                                    {...careerForm.register('sk_number')}
                                  />
                                </FormField>
                                <FormField label="Gaji Pokok Baru (Opsional)">
                                  <Controller
                                    control={careerForm.control}
                                    name="base_salary"
                                    render={({ field }) => (
                                      <CurrencyInput
                                        value={field.value || 0}
                                        onChange={field.onChange}
                                      />
                                    )}
                                  />
                                </FormField>
                              </div>

                              <div className="grid sm:grid-cols-2 gap-3">
                                <FormField
                                  label="Tanggal SK"
                                  required
                                  error={
                                    careerForm.formState.errors.sk_date?.message
                                  }
                                >
                                  <Controller
                                    control={careerForm.control}
                                    name="sk_date"
                                    render={({ field }) => (
                                      <DatePicker
                                        value={field.value}
                                        onChange={field.onChange}
                                      />
                                    )}
                                  />
                                </FormField>
                                <FormField
                                  label="TMT Berlaku"
                                  required
                                  error={
                                    careerForm.formState.errors.tmt_date
                                      ?.message
                                  }
                                >
                                  <Controller
                                    control={careerForm.control}
                                    name="tmt_date"
                                    render={({ field }) => (
                                      <DatePicker
                                        value={field.value}
                                        onChange={field.onChange}
                                      />
                                    )}
                                  />
                                </FormField>
                              </div>

                              <FormField label="Catatan / Dasar SK">
                                <Input
                                  placeholder="Keterangan singkat SK..."
                                  {...careerForm.register('notes')}
                                />
                              </FormField>

                              <div className="flex items-center justify-between pt-1">
                                <div className="flex items-center gap-2">
                                  <Controller
                                    control={careerForm.control}
                                    name="apply_to_profile"
                                    render={({ field }) => (
                                      <Checkbox
                                        id="apply-profile"
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                        size="sm"
                                      />
                                    )}
                                  />
                                  <Label
                                    htmlFor="apply-profile"
                                    className="text-xs font-normal cursor-pointer"
                                  >
                                    Terapkan perubahan langsung ke profil aktif
                                  </Label>
                                </div>

                                <Button
                                  type="submit"
                                  size="sm"
                                  variant="mono"
                                  disabled={addCareerMutation.isPending}
                                >
                                  {addCareerMutation.isPending && (
                                    <LoaderCircleIcon className="size-3.5 animate-spin" />
                                  )}
                                  Simpan SK
                                </Button>
                              </div>
                            </form>
                          </CardContent>
                        </Card>
                      )}

                      <div className="space-y-3">
                        {(emp.careers || []).map((c) => {
                          const typeMeta = CAREER_RECORD_TYPES.find(
                            (t) => t.value === c.record_type,
                          );
                          return (
                            <Card key={c.id} className="rounded-md">
                              <CardContent className="p-4 flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div className="size-9 rounded-md bg-accent/60 flex items-center justify-center shrink-0 mt-0.5">
                                    <Briefcase className="size-4 text-primary" />
                                  </div>
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-sm font-medium text-foreground">
                                        {c.sk_number}
                                      </span>
                                      <Badge
                                        size="sm"
                                        variant={typeMeta?.variant || 'secondary'}
                                        appearance="light"
                                      >
                                        {typeMeta?.label || c.record_type}
                                      </Badge>
                                    </div>
                                    <p className="text-xs text-secondary-foreground">
                                      {c.position_title || '-'}
                                      {c.rank ? ` • Gol. ${c.rank.code}` : ''}
                                      {c.org_unit
                                        ? ` • ${c.org_unit.short_name}`
                                        : ''}
                                    </p>
                                    {c.notes && (
                                      <p className="text-xs text-muted-foreground">
                                        {c.notes}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <span className="text-xs font-medium text-foreground tabular-nums block">
                                    TMT {formatDate(c.tmt_date)}
                                  </span>
                                  {c.base_salary > 0 && (
                                    <span className="text-xs text-muted-foreground tabular-nums">
                                      {formatCurrency(c.base_salary)}
                                    </span>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </TabsContent>

                    {/* TAB 3: KONTRAK & TRANSISI (atau KGB & BUP untuk PNS) */}
                    <TabsContent value="contracts" className="space-y-4">
                      {emp.category === 'pns' ? (
                        <Card className="rounded-md">
                          <CardHeader className="min-h-[38px] bg-accent/50">
                            <CardTitle className="text-2sm">
                              Proyeksi KGB, Kenaikan Pangkat &amp; Pensiun (BUP)
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-4 space-y-3">
                            <KeyValRow
                              label="Jadwal KGB Berikutnya (2 Tahunan)"
                              value={formatDate(emp.next_kgb_date)}
                            />
                            <Separator />
                            <KeyValRow
                              label="Jadwal Kenaikan Pangkat Reguler"
                              value={formatDate(emp.next_promotion_date)}
                            />
                            <Separator />
                            <KeyValRow
                              label={`Batas Usia Pensiun (BUP ${emp.bup_age} Tahun)`}
                              value={formatDate(emp.retirement_date)}
                            />
                            <Separator />
                            <KeyValRow
                              label="Nomor Karpeg"
                              value={emp.karpeg_number || '-'}
                            />
                          </CardContent>
                        </Card>
                      ) : (
                        <>
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <span className="text-sm font-medium text-foreground">
                              Riwayat Perjanjian Kerja &amp; Evaluasi Kinerja
                            </span>
                            <Can
                              permission={[
                                'simpeg.employees.update',
                                'simpeg.employees.manage',
                              ]}
                              mode="any"
                            >
                              <div className="flex items-center gap-2">
                                {(canTransitionToPppk ||
                                  canTransitionToBludTetap) && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setShowContractForm(false);
                                      transitionForm.setValue(
                                        'target_category',
                                        canTransitionToPppk
                                          ? 'pppk'
                                          : 'blud_tetap',
                                      );
                                      setShowTransitionForm((v) => !v);
                                    }}
                                  >
                                    <ArrowUpRight className="size-3.5" />
                                    {canTransitionToPppk
                                      ? 'Angkat ke PPPK Penuh'
                                      : 'Angkat Tetap BLUD'}
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant={
                                    showContractForm ? 'outline' : 'mono'
                                  }
                                  onClick={() => {
                                    setShowTransitionForm(false);
                                    setShowContractForm((v) => !v);
                                  }}
                                >
                                  <RefreshCw className="size-3.5" />
                                  {showContractForm
                                    ? 'Tutup Form'
                                    : 'Perpanjang Kontrak'}
                                </Button>
                              </div>
                            </Can>
                          </div>

                          {/* Form Perpanjangan Kontrak */}
                          {showContractForm && (
                            <Card className="rounded-md">
                              <CardHeader className="min-h-[38px] bg-accent/50">
                                <CardTitle className="text-2sm">
                                  Proses Perpanjangan Perjanjian Kerja
                                </CardTitle>
                              </CardHeader>
                              <CardContent className="pt-4">
                                <form
                                  onSubmit={contractForm.handleSubmit(
                                    handleSaveContract,
                                  )}
                                  className="space-y-3"
                                >
                                  <div className="grid sm:grid-cols-3 gap-3">
                                    <FormField
                                      label="Nomor Kontrak Baru"
                                      required
                                      error={
                                        contractForm.formState.errors
                                          .contract_number?.message
                                      }
                                    >
                                      <Input
                                        placeholder="PK/2026/0199"
                                        {...contractForm.register(
                                          'contract_number',
                                        )}
                                      />
                                    </FormField>
                                    <FormField
                                      label="Mulai Kontrak"
                                      required
                                      error={
                                        contractForm.formState.errors.start_date
                                          ?.message
                                      }
                                    >
                                      <Controller
                                        control={contractForm.control}
                                        name="start_date"
                                        render={({ field }) => (
                                          <DatePicker
                                            value={field.value}
                                            onChange={field.onChange}
                                          />
                                        )}
                                      />
                                    </FormField>
                                    <FormField
                                      label="Berakhir Kontrak"
                                      required
                                      error={
                                        contractForm.formState.errors.end_date
                                          ?.message
                                      }
                                    >
                                      <Controller
                                        control={contractForm.control}
                                        name="end_date"
                                        render={({ field }) => (
                                          <DatePicker
                                            value={field.value}
                                            onChange={field.onChange}
                                          />
                                        )}
                                      />
                                    </FormField>
                                  </div>

                                  <div className="grid sm:grid-cols-3 gap-3">
                                    <FormField label="Predikat Evaluasi Kinerja">
                                      <Controller
                                        control={contractForm.control}
                                        name="evaluation_grade"
                                        render={({ field }) => (
                                          <Select
                                            value={field.value}
                                            onValueChange={field.onChange}
                                          >
                                            <SelectTrigger>
                                              <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                              {EVALUATION_GRADES.map((g) => (
                                                <SelectItem key={g} value={g}>
                                                  {g}
                                                </SelectItem>
                                              ))}
                                            </SelectContent>
                                          </Select>
                                        )}
                                      />
                                    </FormField>
                                    <FormField label="Skor Kinerja (0–100)">
                                      <Input
                                        type="number"
                                        step="0.5"
                                        className="tabular-nums"
                                        {...contractForm.register(
                                          'evaluation_score',
                                        )}
                                      />
                                    </FormField>
                                    {emp.category === 'pppk_paruh_waktu' && (
                                      <FormField label="Jam Kerja / Minggu">
                                        <Input
                                          type="number"
                                          min={4}
                                          max={37}
                                          className="tabular-nums"
                                          {...contractForm.register(
                                            'work_hours_per_week',
                                          )}
                                        />
                                      </FormField>
                                    )}
                                  </div>

                                  <div className="flex justify-end">
                                    <Button
                                      type="submit"
                                      size="sm"
                                      variant="mono"
                                      disabled={renewContractMutation.isPending}
                                    >
                                      {renewContractMutation.isPending && (
                                        <LoaderCircleIcon className="size-3.5 animate-spin" />
                                      )}
                                      Simpan Perpanjangan
                                    </Button>
                                  </div>
                                </form>
                              </CardContent>
                            </Card>
                          )}

                          {/* Form Transisi Kategori (PPPK Paruh Waktu -> PPPK Penuh Waktu / BLUD Kontrak -> BLUD Tetap) */}
                          {showTransitionForm && (
                            <Card className="rounded-md">
                              <CardHeader className="min-h-[38px] bg-accent/50">
                                <CardTitle className="text-2sm">
                                  {canTransitionToPppk
                                    ? 'Pengangkatan Resmi: PPPK Paruh Waktu → PPPK Penuh Waktu'
                                    : 'Pengangkatan Resmi: Kontrak BLUD → Pegawai Tetap BLUD'}
                                </CardTitle>
                              </CardHeader>
                              <CardContent className="pt-4">
                                <form
                                  onSubmit={transitionForm.handleSubmit(
                                    handleSaveTransition,
                                  )}
                                  className="space-y-3"
                                >
                                  <div className="grid sm:grid-cols-3 gap-3">
                                    <FormField
                                      label="Nomor SK Pengangkatan"
                                      required
                                      error={
                                        transitionForm.formState.errors
                                          .sk_number?.message
                                      }
                                    >
                                      <Input
                                        placeholder="SK-PPPK/2026/0401"
                                        {...transitionForm.register(
                                          'sk_number',
                                        )}
                                      />
                                    </FormField>
                                    <FormField
                                      label="Tanggal SK"
                                      required
                                      error={
                                        transitionForm.formState.errors.sk_date
                                          ?.message
                                      }
                                    >
                                      <Controller
                                        control={transitionForm.control}
                                        name="sk_date"
                                        render={({ field }) => (
                                          <DatePicker
                                            value={field.value}
                                            onChange={field.onChange}
                                          />
                                        )}
                                      />
                                    </FormField>
                                    <FormField
                                      label="TMT Berlaku"
                                      required
                                      error={
                                        transitionForm.formState.errors.tmt_date
                                          ?.message
                                      }
                                    >
                                      <Controller
                                        control={transitionForm.control}
                                        name="tmt_date"
                                        render={({ field }) => (
                                          <DatePicker
                                            value={field.value}
                                            onChange={field.onChange}
                                          />
                                        )}
                                      />
                                    </FormField>
                                  </div>

                                  {canTransitionToPppk && (
                                    <div className="grid sm:grid-cols-2 gap-3">
                                      <FormField
                                        label="Golongan PPPK (I–XVII)"
                                        required
                                        error={
                                          transitionForm.formState.errors
                                            .rank_id?.message
                                        }
                                      >
                                        <Controller
                                          control={transitionForm.control}
                                          name="rank_id"
                                          render={({ field }) => (
                                            <Select
                                              value={
                                                field.value
                                                  ? String(field.value)
                                                  : ''
                                              }
                                              onValueChange={(v) =>
                                                field.onChange(Number(v))
                                              }
                                            >
                                              <SelectTrigger>
                                                <SelectValue placeholder="Pilih Golongan PPPK" />
                                              </SelectTrigger>
                                              <SelectContent>
                                                {(refs?.ranks?.pppk || []).map(
                                                  (r) => (
                                                    <SelectItem
                                                      key={r.id}
                                                      value={String(r.id)}
                                                    >
                                                      {r.label}
                                                    </SelectItem>
                                                  ),
                                                )}
                                              </SelectContent>
                                            </Select>
                                          )}
                                        />
                                      </FormField>

                                      <FormField
                                        label="Berakhir Kontrak PPPK Baru"
                                        required
                                        error={
                                          transitionForm.formState.errors
                                            .contract_end_date?.message
                                        }
                                      >
                                        <Controller
                                          control={transitionForm.control}
                                          name="contract_end_date"
                                          render={({ field }) => (
                                            <DatePicker
                                              value={field.value || ''}
                                              onChange={field.onChange}
                                            />
                                          )}
                                        />
                                      </FormField>
                                    </div>
                                  )}

                                  <div className="grid sm:grid-cols-2 gap-3">
                                    <FormField
                                      label="Gaji Pokok Baru"
                                      required
                                    >
                                      <Controller
                                        control={transitionForm.control}
                                        name="base_salary"
                                        render={({ field }) => (
                                          <CurrencyInput
                                            value={field.value}
                                            onChange={field.onChange}
                                          />
                                        )}
                                      />
                                    </FormField>
                                    <FormField label="TPP / Tunjangan Baru">
                                      <Controller
                                        control={transitionForm.control}
                                        name="allowance_amount"
                                        render={({ field }) => (
                                          <CurrencyInput
                                            value={field.value}
                                            onChange={field.onChange}
                                          />
                                        )}
                                      />
                                    </FormField>
                                  </div>

                                  <FormField label="Dasar / Catatan Pengangkatan">
                                    <Textarea
                                      className="min-h-[60px]"
                                      placeholder="Lulus evaluasi kinerja & penetapan formasi..."
                                      {...transitionForm.register('notes')}
                                    />
                                  </FormField>

                                  <div className="flex justify-end">
                                    <Button
                                      type="submit"
                                      size="sm"
                                      variant="mono"
                                      disabled={transitionMutation.isPending}
                                    >
                                      {transitionMutation.isPending && (
                                        <LoaderCircleIcon className="size-3.5 animate-spin" />
                                      )}
                                      Konfirmasi Pengangkatan
                                    </Button>
                                  </div>
                                </form>
                              </CardContent>
                            </Card>
                          )}

                          {/* List Riwayat Kontrak */}
                          <div className="space-y-3">
                            {(emp.contracts || []).map((ct) => (
                              <Card key={ct.id} className="rounded-md">
                                <CardContent className="p-4 flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-3 min-w-0">
                                    <div className="size-9 rounded-md bg-accent/60 flex items-center justify-center shrink-0 mt-0.5">
                                      <FileText className="size-4 text-primary" />
                                    </div>
                                    <div className="space-y-1 min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-sm font-medium text-foreground">
                                          {ct.contract_number}
                                        </span>
                                        <Badge
                                          size="sm"
                                          variant={
                                            ct.status === 'aktif'
                                              ? 'success'
                                              : ct.status ===
                                                  'ditingkatkan_pppk'
                                                ? 'primary'
                                                : 'secondary'
                                          }
                                          appearance="light"
                                        >
                                          {ct.status.replace('_', ' ')}
                                        </Badge>
                                      </div>
                                      <p className="text-xs text-secondary-foreground tabular-nums">
                                        {formatDate(ct.start_date)} –{' '}
                                        {ct.end_date
                                          ? formatDate(ct.end_date)
                                          : 'Tetap (Tanpa Batas)'}
                                        {ct.work_hours_per_week
                                          ? ` • ${ct.work_hours_per_week} jam/mgg`
                                          : ''}
                                      </p>
                                      {ct.notes && (
                                        <p className="text-xs text-muted-foreground">
                                          {ct.notes}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  <div className="text-right shrink-0 space-y-1">
                                    <span className="text-xs font-medium text-foreground tabular-nums block">
                                      {formatCurrency(ct.remuneration_amount)}
                                    </span>
                                    {ct.evaluation_grade && (
                                      <Badge
                                        size="sm"
                                        variant="outline"
                                        className="tabular-nums"
                                      >
                                        {ct.evaluation_grade}
                                        {ct.evaluation_score
                                          ? ` (${ct.evaluation_score})`
                                          : ''}
                                      </Badge>
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </>
                      )}
                    </TabsContent>

                    {/* TAB 4: PENDIDIKAN, DIKLAT & STR/SIP */}
                    <TabsContent value="educations" className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-foreground">
                          Pendidikan Formal, Diklat &amp; Sertifikasi STR/SIP
                        </span>
                        <Can
                          permission={[
                            'simpeg.employees.update',
                            'simpeg.employees.manage',
                          ]}
                          mode="any"
                        >
                          <Button
                            size="sm"
                            variant={showEduForm ? 'outline' : 'mono'}
                            onClick={() => setShowEduForm((v) => !v)}
                          >
                            <Plus className="size-3.5" />
                            {showEduForm ? 'Tutup Form' : 'Tambah Riwayat'}
                          </Button>
                        </Can>
                      </div>

                      {showEduForm && (
                        <Card className="rounded-md">
                          <CardHeader className="min-h-[38px] bg-accent/50">
                            <CardTitle className="text-2sm">
                              Tambah Pendidikan / Diklat / STR-SIP
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-4">
                            <form
                              onSubmit={eduForm.handleSubmit(
                                handleSaveEducation,
                              )}
                              className="space-y-3"
                            >
                              <div className="grid sm:grid-cols-3 gap-3">
                                <FormField label="Kategori" required>
                                  <Controller
                                    control={eduForm.control}
                                    name="entry_type"
                                    render={({ field }) => (
                                      <Select
                                        value={field.value}
                                        onValueChange={field.onChange}
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {EDUCATION_ENTRY_TYPES.map((t) => (
                                            <SelectItem
                                              key={t.value}
                                              value={t.value}
                                            >
                                              {t.label}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )}
                                  />
                                </FormField>
                                <FormField label="Jenjang / Jenis" required>
                                  <Controller
                                    control={eduForm.control}
                                    name="level"
                                    render={({ field }) => (
                                      <Select
                                        value={field.value}
                                        onValueChange={field.onChange}
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {EDUCATION_LEVELS.map((lvl) => (
                                            <SelectItem key={lvl} value={lvl}>
                                              {lvl}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )}
                                  />
                                </FormField>
                                <FormField label="Tahun Lulus / Terbit">
                                  <Input
                                    type="number"
                                    className="tabular-nums"
                                    {...eduForm.register('graduation_year')}
                                  />
                                </FormField>
                              </div>

                              <div className="grid sm:grid-cols-2 gap-3">
                                <FormField
                                  label="Institusi / Lembaga Penerbit"
                                  required
                                  error={
                                    eduForm.formState.errors.institution
                                      ?.message
                                  }
                                >
                                  <Input
                                    placeholder="Universitas / Konsil Kesehatan / BPSDM"
                                    {...eduForm.register('institution')}
                                  />
                                </FormField>
                                <FormField label="Jurusan / Nama Sertifikasi">
                                  <Input
                                    placeholder="cth: Ilmu Administrasi / STR Perawat"
                                    {...eduForm.register('major')}
                                  />
                                </FormField>
                              </div>

                              <div className="grid sm:grid-cols-2 gap-3">
                                <FormField label="No. Ijazah / Sertifikat / STR">
                                  <Input
                                    placeholder="Nomor dokumen"
                                    {...eduForm.register('certificate_number')}
                                  />
                                </FormField>
                                <FormField label="Masa Berlaku (Jika STR/SIP)">
                                  <Controller
                                    control={eduForm.control}
                                    name="expires_at"
                                    render={({ field }) => (
                                      <DatePicker
                                        value={field.value || ''}
                                        onChange={field.onChange}
                                      />
                                    )}
                                  />
                                </FormField>
                              </div>

                              <div className="flex justify-end">
                                <Button
                                  type="submit"
                                  size="sm"
                                  variant="mono"
                                  disabled={addEduMutation.isPending}
                                >
                                  {addEduMutation.isPending && (
                                    <LoaderCircleIcon className="size-3.5 animate-spin" />
                                  )}
                                  Simpan Riwayat
                                </Button>
                              </div>
                            </form>
                          </CardContent>
                        </Card>
                      )}

                      <div className="space-y-3">
                        {(emp.educations || []).length === 0 ? (
                          <p className="text-xs text-muted-foreground py-4">
                            Belum ada data pendidikan atau sertifikasi.
                          </p>
                        ) : (
                          emp.educations.map((ed) => (
                            <Card key={ed.id} className="rounded-md">
                              <CardContent className="p-4 flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div className="size-9 rounded-md bg-accent/60 flex items-center justify-center shrink-0 mt-0.5">
                                    {ed.entry_type === 'sertifikasi_str' ? (
                                      <Award className="size-4 text-primary" />
                                    ) : (
                                      <GraduationCap className="size-4 text-primary" />
                                    )}
                                  </div>
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-sm font-medium text-foreground">
                                        {ed.level} — {ed.institution}
                                      </span>
                                      {ed.is_highest && (
                                        <Badge
                                          size="sm"
                                          variant="primary"
                                          appearance="light"
                                        >
                                          Pendidikan Tertinggi
                                        </Badge>
                                      )}
                                      {ed.entry_type === 'sertifikasi_str' && (
                                        <Badge
                                          size="sm"
                                          variant="info"
                                          appearance="light"
                                        >
                                          STR / SIP
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="text-xs text-secondary-foreground">
                                      {ed.major || '-'}
                                      {ed.graduation_year
                                        ? ` • Tahun ${ed.graduation_year}`
                                        : ''}
                                    </p>
                                    {(ed.certificate_number || ed.expires_at) && (
                                      <p className="text-xs text-muted-foreground tabular-nums">
                                        {ed.certificate_number
                                          ? `No: ${ed.certificate_number}`
                                          : ''}
                                        {ed.expires_at
                                          ? ` • Berlaku s.d. ${formatDate(ed.expires_at)}`
                                          : ''}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <Can
                                  permission={[
                                    'simpeg.employees.update',
                                    'simpeg.employees.manage',
                                  ]}
                                  mode="any"
                                >
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    mode="icon"
                                    onClick={() =>
                                      deleteEduMutation.mutate({
                                        employeeId: emp.id,
                                        educationId: ed.id,
                                      })
                                    }
                                  >
                                    <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
                                  </Button>
                                </Can>
                              </CardContent>
                            </Card>
                          ))
                        )}
                      </div>
                    </TabsContent>

                    {/* TAB 5: AKTIVITAS & AKUN LOGIN RBAC */}
                    <TabsContent value="activity" className="space-y-5">
                      <Card className="rounded-md">
                        <CardHeader className="min-h-[38px] bg-accent/50">
                          <CardTitle className="text-2sm">
                            Sinkronisasi Akun Login Sistem (RBAC)
                          </CardTitle>
                          <Button
                            mode="link"
                            underline="solid"
                            size="sm"
                            asChild
                          >
                            <Link to="/blueprint/users">
                              Kelola di Modul RBAC
                            </Link>
                          </Button>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-2.5">
                          {emp.user_account ? (
                            <>
                              <KeyValRow
                                label="Username / Email"
                                value={emp.user_account.email}
                              />
                              <Separator />
                              <KeyValRow
                                label="Status Akses"
                                value={
                                  emp.user_account.is_active
                                    ? 'Aktif (Dapat Login)'
                                    : 'Nonaktif (Sesi Dicabut)'
                                }
                              />
                              <Separator />
                              <KeyValRow
                                label="Role RBAC Aktif"
                                value={
                                  (emp.user_account.roles || []).join(', ') ||
                                  '-'
                                }
                              />
                              <Separator />
                              <KeyValRow
                                label="Login Terakhir"
                                value={
                                  emp.user_account.last_login_at
                                    ? formatDateTime(
                                        emp.user_account.last_login_at,
                                      )
                                    : 'Belum pernah login'
                                }
                              />
                            </>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              Belum terhubung ke akun pengguna.
                            </p>
                          )}
                        </CardContent>
                      </Card>

                      <Card className="rounded-md">
                        <CardHeader className="min-h-[38px] bg-accent/50">
                          <CardTitle className="text-2sm">
                            Jejak Audit Perubahan Data
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-3">
                          {(emp.activity_logs || []).length === 0 ? (
                            <p className="text-xs text-muted-foreground">
                              Belum ada aktivitas audit tercatat untuk pegawai
                              ini.
                            </p>
                          ) : (
                            emp.activity_logs.map((log, idx) => (
                              <div key={log.id}>
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-2.5">
                                    {log.action.includes('transition') ? (
                                      <ShieldCheck className="size-4 text-blue-500 mt-0.5 shrink-0" />
                                    ) : (
                                      <CheckCircle2 className="size-4 text-green-500 mt-0.5 shrink-0" />
                                    )}
                                    <div className="space-y-0.5">
                                      <p className="text-2sm font-medium text-foreground">
                                        {log.action}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        Oleh {log.actor_name}
                                      </p>
                                    </div>
                                  </div>
                                  <span className="flex items-center gap-1 text-xs text-muted-foreground shrink-0 tabular-nums">
                                    <Clock className="size-3" />
                                    {formatDateTime(log.created_at)}
                                  </span>
                                </div>
                                {idx < emp.activity_logs.length - 1 && (
                                  <Separator className="my-3" />
                                )}
                              </div>
                            ))
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
            )}
          </ScrollArea>
        </SheetBody>

        <SheetFooter className="flex-row border-t not-only-of-type:justify-between items-center p-5 border-border gap-2">
          <div>
            {emp && onDelete && (
              <Can
                permission={[
                  'simpeg.employees.delete',
                  'simpeg.employees.manage',
                ]}
                mode="any"
              >
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => onDelete(emp)}
                >
                  Arsipkan Pegawai
                </Button>
              </Can>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="outline" onClick={() => onOpenChange?.(false)}>
              Tutup
            </Button>
            {emp && (
              <Can
                permission={[
                  'simpeg.employees.update',
                  'simpeg.employees.manage',
                ]}
                mode="any"
              >
                <Button
                  variant="mono"
                  onClick={() => {
                    onOpenChange?.(false);
                    onEdit?.(emp);
                  }}
                >
                  Ubah Data
                </Button>
              </Can>
            )}
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
