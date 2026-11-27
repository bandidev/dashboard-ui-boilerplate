import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Copy, KeyRound, LoaderCircleIcon } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { CurrencyInput, DatePicker, FormField } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { formatCurrency, formatDate } from '@/lib/format';
import { useWorkspace } from '@/providers/workspace-context';
import { applyServerErrorsToForm } from '@/services/api-client';
import {
  useCreateEmployeeMutation,
  useSimpegReferencesQuery,
  useUpdateEmployeeMutation,
} from '../../hooks/use-simpeg';
import {
  BLUD_TYPE_OPTIONS,
  CATEGORY_META,
  EMPLOYEE_CATEGORY_OPTIONS,
  employeeFormSchema,
  EMPLOYMENT_STATUS_OPTIONS,
  estimateRetirementDate,
  formatNip,
  POSITION_TYPE_OPTIONS,
  TRANSITION_STATUS_OPTIONS,
} from '../../schemas/simpeg.schema';

const FORM_ID = 'metronic-simpeg-employee-form';

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Authentic Metronic 2-column Split Form Sheet modeled verbatim after
 * `store-inventory/pages/components/product-form-sheet.jsx` & `DESIGN.md`.
 */
export function EmployeeFormSheet({ open, onOpenChange, employee }) {
  const isEdit = Boolean(employee?.id);
  const { orgUnitId } = useWorkspace();
  const { data: refs } = useSimpegReferencesQuery();

  const createMutation = useCreateEmployeeMutation();
  const updateMutation = useUpdateEmployeeMutation();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const [provisionedInfo, setProvisionedInfo] = useState(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  const orgUnits = useMemo(() => refs?.org_units || [], [refs]);
  const pnsRanks = useMemo(() => refs?.ranks?.pns || [], [refs]);
  const pppkRanks = useMemo(() => refs?.ranks?.pppk || [], [refs]);
  const positions = useMemo(() => refs?.positions || [], [refs]);
  const roles = useMemo(() => refs?.roles || [], [refs]);

  const defaultRoleId = useMemo(
    () => roles.find((r) => r.is_default)?.id || roles[0]?.id || null,
    [roles],
  );

  const defaultOrgUnitId = useMemo(() => {
    if (employee?.org_unit_id) return Number(employee.org_unit_id);
    if (orgUnitId !== 'all') return Number(orgUnitId);
    return Number(orgUnits[0]?.id || 1);
  }, [employee, orgUnitId, orgUnits]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      category: 'pns',
      org_unit_id: defaultOrgUnitId,
      nip: '',
      employee_number: '',
      nik: '',
      full_name: '',
      front_title: '',
      back_title: '',
      gender: 'L',
      birth_place: '',
      birth_date: '',
      email: '',
      phone: '',
      address: '',
      employment_status: 'aktif',
      join_date: getTodayIso(),
      rank_id: null,
      position_id: null,
      position_title: '',
      position_type: 'fungsional',
      echelon: '',
      job_class: 8,
      work_unit_detail: '',
      pns_status: 'pns',
      tmt_cpns: '',
      tmt_pns: '',
      tmt_rank: '',
      tmt_position: '',
      mkg_years: 0,
      mkg_months: 0,
      next_kgb_date: '',
      next_promotion_date: '',
      bup_age: 58,
      karpeg_number: '',
      contract_number: '',
      contract_start_date: '',
      contract_end_date: '',
      work_hours_per_week: 24,
      work_schedule_note: '',
      transition_status: 'none',
      blud_employment_type: 'kontrak_blud',
      funding_source: 'apbd',
      credential_number: '',
      credential_expires_at: '',
      base_salary: 0,
      allowance_amount: 0,
      service_incentive: 0,
      annual_leave_quota: 12,
      notes: '',
      account_role_id: defaultRoleId,
      account_password: '',
    },
  });

  const watched = useWatch({ control });
  const category = watched?.category || 'pns';

  useUnsavedChanges(open && isDirty);

  useEffect(() => {
    if (!open) return;
    if (employee) {
      reset({
        category: employee.category || 'pns',
        org_unit_id: Number(employee.org_unit_id || defaultOrgUnitId),
        nip: employee.nip || '',
        employee_number: employee.employee_number || '',
        nik: employee.nik || '',
        full_name: employee.full_name || '',
        front_title: employee.front_title || '',
        back_title: employee.back_title || '',
        gender: employee.gender || 'L',
        birth_place: employee.birth_place || '',
        birth_date: employee.birth_date || '',
        email: employee.email || '',
        phone: employee.phone || '',
        address: employee.address || '',
        employment_status: employee.employment_status || 'aktif',
        join_date: employee.join_date || getTodayIso(),
        rank_id: employee.rank_id ? Number(employee.rank_id) : null,
        position_id: employee.position_id ? Number(employee.position_id) : null,
        position_title: employee.position_title || '',
        position_type: employee.position_type || 'fungsional',
        echelon: employee.echelon || '',
        job_class: employee.job_class ? Number(employee.job_class) : null,
        work_unit_detail: employee.work_unit_detail || '',
        pns_status: employee.pns_status || 'pns',
        tmt_cpns: employee.tmt_cpns || '',
        tmt_pns: employee.tmt_pns || '',
        tmt_rank: employee.tmt_rank || '',
        tmt_position: employee.tmt_position || '',
        mkg_years: Number(employee.mkg_years ?? 0),
        mkg_months: Number(employee.mkg_months ?? 0),
        next_kgb_date: employee.next_kgb_date || '',
        next_promotion_date: employee.next_promotion_date || '',
        bup_age: Number(employee.bup_age ?? 58),
        karpeg_number: employee.karpeg_number || '',
        contract_number: employee.contract_number || '',
        contract_start_date: employee.contract_start_date || '',
        contract_end_date: employee.contract_end_date || '',
        work_hours_per_week: employee.work_hours_per_week
          ? Number(employee.work_hours_per_week)
          : 24,
        work_schedule_note: employee.work_schedule_note || '',
        transition_status: employee.transition_status || 'none',
        blud_employment_type: employee.blud_employment_type || 'kontrak_blud',
        funding_source:
          employee.funding_source ||
          (employee.category === 'blud' ? 'pendapatan_blud' : 'apbd'),
        credential_number: employee.credential_number || '',
        credential_expires_at: employee.credential_expires_at || '',
        base_salary: Number(employee.base_salary ?? 0),
        allowance_amount: Number(employee.allowance_amount ?? 0),
        service_incentive: Number(employee.service_incentive ?? 0),
        annual_leave_quota: Number(employee.annual_leave_quota ?? 12),
        notes: employee.notes || '',
        account_role_id: defaultRoleId,
        account_password: '',
      });
    } else {
      reset({
        category: 'pns',
        org_unit_id: defaultOrgUnitId,
        nip: '',
        employee_number: '',
        nik: '',
        full_name: '',
        front_title: '',
        back_title: '',
        gender: 'L',
        birth_place: '',
        birth_date: '',
        email: '',
        phone: '',
        address: '',
        employment_status: 'aktif',
        join_date: getTodayIso(),
        rank_id: pnsRanks[8]?.id || null,
        position_id: null,
        position_title: '',
        position_type: 'fungsional',
        echelon: '',
        job_class: 8,
        work_unit_detail: '',
        pns_status: 'pns',
        tmt_cpns: '',
        tmt_pns: '',
        tmt_rank: '',
        tmt_position: '',
        mkg_years: 0,
        mkg_months: 0,
        next_kgb_date: '',
        next_promotion_date: '',
        bup_age: 58,
        karpeg_number: '',
        contract_number: '',
        contract_start_date: '',
        contract_end_date: '',
        work_hours_per_week: 24,
        work_schedule_note: '',
        transition_status: 'none',
        blud_employment_type: 'kontrak_blud',
        funding_source: 'apbd',
        credential_number: '',
        credential_expires_at: '',
        base_salary: 3500000,
        allowance_amount: 4500000,
        service_incentive: 0,
        annual_leave_quota: 12,
        notes: '',
        account_role_id: defaultRoleId,
        account_password: '',
      });
    }
  }, [open, employee, defaultOrgUnitId, defaultRoleId, pnsRanks, reset]);

  const handleCategorySwitch = (nextCat) => {
    setValue('category', nextCat, { shouldDirty: true });
    if (nextCat === 'pns') {
      setValue('funding_source', 'apbd');
      setValue('service_incentive', 0);
      setValue('position_type', 'fungsional');
      setValue('rank_id', pnsRanks[8]?.id || null);
      setValue('pns_status', 'pns');
    } else if (nextCat === 'pppk') {
      setValue('funding_source', 'apbd');
      setValue('service_incentive', 0);
      setValue('position_type', 'fungsional');
      setValue('rank_id', pppkRanks[8]?.id || null);
    } else if (nextCat === 'pppk_paruh_waktu') {
      setValue('funding_source', 'apbd');
      setValue('rank_id', null);
      setValue('service_incentive', 0);
      setValue('position_type', 'operasional_pw');
      setValue('work_hours_per_week', watched?.work_hours_per_week || 24);
      setValue('transition_status', 'eligible');
    } else if (nextCat === 'blud') {
      setValue('funding_source', 'pendapatan_blud');
      setValue('rank_id', null);
      setValue('nip', '');
      setValue('position_type', 'profesional_blud');
      setValue('blud_employment_type', watched?.blud_employment_type || 'kontrak_blud');
      const rsud = orgUnits.find((u) => u.code === 'RSUD');
      if (rsud && !isEdit) {
        setValue('org_unit_id', rsud.id);
      }
    }
  };

  const handlePositionPreset = (posIdStr) => {
    const pos = positions.find((p) => String(p.id) === String(posIdStr));
    if (!pos) return;
    setValue('position_id', pos.id, { shouldDirty: true });
    setValue('position_title', pos.name, { shouldDirty: true });
    setValue('position_type', pos.position_type, { shouldDirty: true });
    setValue('echelon', pos.echelon || '', { shouldDirty: true });
    setValue('job_class', pos.job_class, { shouldDirty: true });
    setValue('bup_age', pos.bup_age, { shouldDirty: true });
    if (pos.default_tpp > 0 && category !== 'blud' && category !== 'pppk_paruh_waktu') {
      setValue('allowance_amount', pos.default_tpp, { shouldDirty: true });
    }
  };

  const onSubmit = async (values) => {
    const cleanPayload = {
      ...values,
      nip: values.category === 'blud' ? null : values.nip || null,
      employee_number:
        values.category === 'blud' ? values.employee_number || null : null,
      nik: values.nik || null,
      birth_date: values.birth_date || null,
      rank_id: ['pns', 'pppk'].includes(values.category)
        ? values.rank_id || null
        : null,
      tmt_cpns: values.tmt_cpns || null,
      tmt_pns: values.tmt_pns || null,
      tmt_rank: values.tmt_rank || null,
      tmt_position: values.tmt_position || null,
      next_kgb_date: values.next_kgb_date || null,
      next_promotion_date: values.next_promotion_date || null,
      contract_start_date: values.contract_start_date || null,
      contract_end_date:
        values.category === 'blud' &&
        values.blud_employment_type === 'tetap_blud'
          ? null
          : values.contract_end_date || null,
      credential_expires_at: values.credential_expires_at || null,
      account_password: values.account_password || null,
    };

    if (isEdit) {
      delete cleanPayload.account_role_id;
      delete cleanPayload.account_password;
    }

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          id: employee.id,
          payload: cleanPayload,
        });
        onOpenChange?.(false);
      } else {
        const res = await createMutation.mutateAsync(cleanPayload);
        onOpenChange?.(false);
        if (res?.provisionedAccount) {
          setProvisionedInfo(res.provisionedAccount);
          setCopiedPwd(false);
        }
      }
    } catch (err) {
      applyServerErrorsToForm(err, setError);
    }
  };

  const activeRanks = category === 'pppk' ? pppkRanks : pnsRanks;
  const selectedUnit = orgUnits.find(
    (u) => String(u.id) === String(watched?.org_unit_id),
  );
  const selectedRole = roles.find(
    (r) => String(r.id) === String(watched?.account_role_id),
  );
  const catMeta = CATEGORY_META[category];

  const totalRemuneration =
    Number(watched?.base_salary || 0) +
    Number(watched?.allowance_amount || 0) +
    (category === 'blud' ? Number(watched?.service_incentive || 0) : 0);

  const estimatedBup =
    category === 'pns'
      ? estimateRetirementDate(watched?.birth_date, watched?.bup_age)
      : null;

  const handleCopyCredentials = async () => {
    if (!provisionedInfo) return;
    const text = `Email: ${provisionedInfo.email}\nSandi Awal: ${provisionedInfo.plain_password}\nRole: ${provisionedInfo.role_name}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPwd(true);
      toast.success('Kredensial akun login disalin ke clipboard.');
    } catch {
      toast.info('Salin kredensial secara manual dari dialog.');
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="gap-0 w-[min(1080px,calc(100vw-2.5rem))] sm:max-w-none inset-5 border start-auto h-auto rounded-lg p-0 [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
          <SheetHeader className="border-b py-3.5 px-5 border-border">
            <SheetTitle className="font-medium">
              {isEdit
                ? `Ubah Data Pegawai — ${employee.display_name}`
                : 'Tambah Pegawai Baru (ASN / BLUD)'}
            </SheetTitle>
          </SheetHeader>

          <SheetBody className="p-0 grow">
            {/* Sub-header toolbar with boxed Metronic Tabs for 4 Categories */}
            <div className="flex justify-between items-center gap-3 flex-wrap border-b border-border px-5 py-3.5">
              <Tabs value={category} onValueChange={handleCategorySwitch}>
                <TabsList className="inline-flex w-auto grow-0 border border-border/80 bg-muted/80">
                  {EMPLOYEE_CATEGORY_OPTIONS.map((opt) => (
                    <TabsTrigger key={opt.value} value={opt.value}>
                      {opt.shortLabel}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <div className="flex items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => onOpenChange?.(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  form={FORM_ID}
                  variant="mono"
                  disabled={isSubmitting}
                >
                  {isSubmitting && (
                    <LoaderCircleIcon className="size-4 animate-spin" />
                  )}
                  {isEdit ? 'Simpan Perubahan' : 'Simpan & Buat Akun'}
                </Button>
              </div>
            </div>

            <ScrollArea
              className="flex flex-col h-[calc(100dvh-15.2rem)] mx-1.5"
              viewportClassName="[&>div]:h-full [&>div>div]:h-full"
            >
              <form
                id={FORM_ID}
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="flex flex-wrap md:flex-nowrap px-3.5 grow"
              >
                {/* Left Column: Primary Dynamic Form Cards */}
                <div className="grow md:border-e border-border md:pe-5 space-y-5 py-5 min-w-0">
                  {/* 1. Identitas Pribadi */}
                  <Card className="rounded-md">
                    <CardHeader className="min-h-[38px] bg-accent/50">
                      <CardTitle className="text-2sm">
                        Identitas Pegawai ({catMeta?.label})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      <div className="grid sm:grid-cols-2 gap-4">
                        {category === 'blud' ? (
                          <FormField
                            label="Nomor Induk Pegawai BLUD"
                            htmlFor="emp-number"
                            required
                            error={errors.employee_number?.message}
                          >
                            <Input
                              id="emp-number"
                              placeholder="cth: BLUD-2026-0155"
                              className="tabular-nums"
                              aria-invalid={Boolean(errors.employee_number)}
                              {...register('employee_number')}
                            />
                          </FormField>
                        ) : (
                          <FormField
                            label={
                              category === 'pns'
                                ? 'NIP PNS (18 Digit)'
                                : category === 'pppk'
                                  ? 'NI PPPK (18 Digit)'
                                  : 'NI PPPK Paruh Waktu (18 Digit)'
                            }
                            htmlFor="emp-nip"
                            required
                            error={errors.nip?.message}
                          >
                            <Input
                              id="emp-nip"
                              maxLength={18}
                              placeholder="18 digit angka tanpa spasi"
                              className="tabular-nums"
                              aria-invalid={Boolean(errors.nip)}
                              {...register('nip')}
                            />
                          </FormField>
                        )}

                        <FormField
                          label="NIK (16 Digit KTP)"
                          htmlFor="emp-nik"
                          error={errors.nik?.message}
                        >
                          <Input
                            id="emp-nik"
                            maxLength={16}
                            placeholder="16 digit angka KTP"
                            className="tabular-nums"
                            {...register('nik')}
                          />
                        </FormField>
                      </div>

                      <div className="grid sm:grid-cols-4 gap-4">
                        <FormField
                          label="Gelar Depan"
                          htmlFor="emp-front-title"
                        >
                          <Input
                            id="emp-front-title"
                            placeholder="Dr. / dr. / Ns."
                            {...register('front_title')}
                          />
                        </FormField>
                        <FormField
                          label="Nama Lengkap"
                          htmlFor="emp-full-name"
                          required
                          error={errors.full_name?.message}
                          className="sm:col-span-2"
                        >
                          <Input
                            id="emp-full-name"
                            placeholder="Nama lengkap sesuai SK"
                            aria-invalid={Boolean(errors.full_name)}
                            {...register('full_name')}
                          />
                        </FormField>
                        <FormField
                          label="Gelar Belakang"
                          htmlFor="emp-back-title"
                        >
                          <Input
                            id="emp-back-title"
                            placeholder="S.Kom / M.Si"
                            {...register('back_title')}
                          />
                        </FormField>
                      </div>

                      <div className="grid sm:grid-cols-3 gap-4">
                        <FormField
                          label="Jenis Kelamin"
                          required
                          error={errors.gender?.message}
                        >
                          <Controller
                            control={control}
                            name="gender"
                            render={({ field }) => (
                              <Select
                                value={field.value}
                                onValueChange={field.onChange}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="L">Laki-laki</SelectItem>
                                  <SelectItem value="P">Perempuan</SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </FormField>

                        <FormField
                          label="Tempat Lahir"
                          htmlFor="emp-birth-place"
                        >
                          <Input
                            id="emp-birth-place"
                            placeholder="cth: Bandung"
                            {...register('birth_place')}
                          />
                        </FormField>

                        <FormField
                          label="Tanggal Lahir"
                          required={category === 'pns'}
                          error={errors.birth_date?.message}
                        >
                          <Controller
                            control={control}
                            name="birth_date"
                            render={({ field }) => (
                              <DatePicker
                                value={field.value || ''}
                                onChange={field.onChange}
                              />
                            )}
                          />
                        </FormField>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <FormField
                          label="Email Dinas (Username Login)"
                          htmlFor="emp-email"
                          required
                          error={errors.email?.message}
                        >
                          <Input
                            id="emp-email"
                            type="email"
                            placeholder="nama.pegawai@instansi.go.id"
                            aria-invalid={Boolean(errors.email)}
                            {...register('email')}
                          />
                        </FormField>

                        <FormField label="No. HP / WhatsApp" htmlFor="emp-phone">
                          <Input
                            id="emp-phone"
                            placeholder="0812-xxxx-xxxx"
                            {...register('phone')}
                          />
                        </FormField>
                      </div>

                      <FormField label="Alamat Domisili" htmlFor="emp-address">
                        <Textarea
                          id="emp-address"
                          className="min-h-[64px]"
                          placeholder="Alamat tempat tinggal saat ini..."
                          {...register('address')}
                        />
                      </FormField>
                    </CardContent>
                  </Card>

                  {/* 2. Penempatan & Jabatan */}
                  <Card className="rounded-md">
                    <CardHeader className="min-h-[38px] bg-accent/50">
                      <CardTitle className="text-2sm">
                        Unit Kerja, Jabatan &amp; Status Kepegawaian
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <FormField
                          label="Perangkat Daerah / OPD"
                          required
                          error={errors.org_unit_id?.message}
                        >
                          <Controller
                            control={control}
                            name="org_unit_id"
                            render={({ field }) => (
                              <Select
                                value={String(field.value || '')}
                                onValueChange={(v) => field.onChange(Number(v))}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Pilih OPD" />
                                </SelectTrigger>
                                <SelectContent>
                                  {orgUnits.map((u) => (
                                    <SelectItem key={u.id} value={String(u.id)}>
                                      {u.code} — {u.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </FormField>

                        <FormField
                          label="Bidang / Subbagian / Instalasi"
                          htmlFor="emp-work-detail"
                        >
                          <Input
                            id="emp-work-detail"
                            placeholder="cth: Bidang Mutasi / Instalasi IGD"
                            {...register('work_unit_detail')}
                          />
                        </FormField>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <FormField label="Preset Master Jabatan (Opsional)">
                          <Select
                            value={
                              watched?.position_id
                                ? String(watched.position_id)
                                : ''
                            }
                            onValueChange={handlePositionPreset}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Pilih preset jabatan..." />
                            </SelectTrigger>
                            <SelectContent>
                              {positions.map((pos) => (
                                <SelectItem key={pos.id} value={String(pos.id)}>
                                  {pos.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormField>

                        <FormField
                          label="Nama Jabatan"
                          htmlFor="emp-pos-title"
                          required
                          error={errors.position_title?.message}
                        >
                          <Input
                            id="emp-pos-title"
                            placeholder="cth: Analis SDM Aparatur Ahli Pertama"
                            aria-invalid={Boolean(errors.position_title)}
                            {...register('position_title')}
                          />
                        </FormField>
                      </div>

                      <div className="grid sm:grid-cols-3 gap-4">
                        <FormField
                          label="Jenis Jabatan"
                          required
                          error={errors.position_type?.message}
                        >
                          <Controller
                            control={control}
                            name="position_type"
                            render={({ field }) => (
                              <Select
                                value={field.value}
                                onValueChange={field.onChange}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {POSITION_TYPE_OPTIONS.map((opt) => (
                                    <SelectItem
                                      key={opt.value}
                                      value={opt.value}
                                    >
                                      {opt.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </FormField>

                        <FormField
                          label="Status Kepegawaian"
                          required
                          error={errors.employment_status?.message}
                        >
                          <Controller
                            control={control}
                            name="employment_status"
                            render={({ field }) => (
                              <Select
                                value={field.value}
                                onValueChange={field.onChange}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {EMPLOYMENT_STATUS_OPTIONS.map((st) => (
                                    <SelectItem key={st.value} value={st.value}>
                                      {st.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </FormField>

                        <FormField
                          label="TMT Masuk Instansi"
                          required
                          error={errors.join_date?.message}
                        >
                          <Controller
                            control={control}
                            name="join_date"
                            render={({ field }) => (
                              <DatePicker
                                value={field.value || ''}
                                onChange={field.onChange}
                              />
                            )}
                          />
                        </FormField>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 3. Data Spesifik Kategori (Dinamis untuk PNS / PPPK / PPPK Paruh Waktu / BLUD) */}
                  <Card className="rounded-md">
                    <CardHeader className="min-h-[38px] bg-accent/50">
                      <CardTitle className="text-2sm">
                        {category === 'pns' &&
                          'Atribut Khusus ASN PNS (Pangkat, KGB & BUP)'}
                        {category === 'pppk' &&
                          'Atribut Khusus ASN PPPK Penuh Waktu (Perpres 11/2024)'}
                        {category === 'pppk_paruh_waktu' &&
                          'Atribut Khusus PPPK Paruh Waktu (KepmenPANRB 16/2025)'}
                        {category === 'blud' &&
                          'Atribut Khusus Pegawai BLUD (Permendagri 79/2018)'}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      {category === 'pns' && (
                        <>
                          <div className="grid sm:grid-cols-3 gap-4">
                            <FormField
                              label="Status CPNS / PNS"
                              required
                              error={errors.pns_status?.message}
                            >
                              <Controller
                                control={control}
                                name="pns_status"
                                render={({ field }) => (
                                  <Select
                                    value={field.value || 'pns'}
                                    onValueChange={field.onChange}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="pns">
                                        PNS (100%)
                                      </SelectItem>
                                      <SelectItem value="cpns">
                                        CPNS (80%)
                                      </SelectItem>
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </FormField>

                            <FormField
                              label="Pangkat & Golongan (I/a–IV/e)"
                              required
                              error={errors.rank_id?.message}
                            >
                              <Controller
                                control={control}
                                name="rank_id"
                                render={({ field }) => (
                                  <Select
                                    value={field.value ? String(field.value) : ''}
                                    onValueChange={(v) =>
                                      field.onChange(Number(v))
                                    }
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Pilih Golongan PNS" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {activeRanks.map((r) => (
                                        <SelectItem
                                          key={r.id}
                                          value={String(r.id)}
                                        >
                                          {r.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </FormField>

                            <FormField
                              label="Batas Usia Pensiun (BUP)"
                              error={errors.bup_age?.message}
                            >
                              <Controller
                                control={control}
                                name="bup_age"
                                render={({ field }) => (
                                  <Select
                                    value={String(field.value || 58)}
                                    onValueChange={(v) =>
                                      field.onChange(Number(v))
                                    }
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="58">
                                        58 Tahun (Adm / Pengawas / Pelaksana)
                                      </SelectItem>
                                      <SelectItem value="60">
                                        60 Tahun (JPT / JF Madya)
                                      </SelectItem>
                                      <SelectItem value="65">
                                        65 Tahun (JF Utama)
                                      </SelectItem>
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </FormField>
                          </div>

                          <div className="grid sm:grid-cols-3 gap-4">
                            <FormField label="Eselon (jika Struktural)">
                              <Input
                                placeholder="II.b / III.b / IV.a"
                                {...register('echelon')}
                              />
                            </FormField>
                            <FormField label="MKG (Tahun)">
                              <Input
                                type="number"
                                min={0}
                                max={50}
                                className="tabular-nums"
                                {...register('mkg_years')}
                              />
                            </FormField>
                            <FormField label="No. Karpeg">
                              <Input
                                placeholder="KPG-2020-xxxx"
                                {...register('karpeg_number')}
                              />
                            </FormField>
                          </div>

                          <div className="grid sm:grid-cols-2 gap-4">
                            <FormField label="Jadwal KGB Berikutnya">
                              <Controller
                                control={control}
                                name="next_kgb_date"
                                render={({ field }) => (
                                  <DatePicker
                                    value={field.value || ''}
                                    onChange={field.onChange}
                                  />
                                )}
                              />
                            </FormField>
                            <FormField label="Jadwal Kenaikan Pangkat">
                              <Controller
                                control={control}
                                name="next_promotion_date"
                                render={({ field }) => (
                                  <DatePicker
                                    value={field.value || ''}
                                    onChange={field.onChange}
                                  />
                                )}
                              />
                            </FormField>
                          </div>
                        </>
                      )}

                      {category === 'pppk' && (
                        <>
                          <div className="grid sm:grid-cols-2 gap-4">
                            <FormField
                              label="Golongan PPPK (I–XVII)"
                              required
                              error={errors.rank_id?.message}
                            >
                              <Controller
                                control={control}
                                name="rank_id"
                                render={({ field }) => (
                                  <Select
                                    value={field.value ? String(field.value) : ''}
                                    onValueChange={(v) =>
                                      field.onChange(Number(v))
                                    }
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Pilih Golongan PPPK" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {pppkRanks.map((r) => (
                                        <SelectItem
                                          key={r.id}
                                          value={String(r.id)}
                                        >
                                          {r.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </FormField>

                            <FormField label="Nomor Perjanjian Kerja (PK)">
                              <Input
                                placeholder="cth: PK/PPPK/2026/0012"
                                {...register('contract_number')}
                              />
                            </FormField>
                          </div>

                          <div className="grid sm:grid-cols-2 gap-4">
                            <FormField
                              label="Mulai Perjanjian Kerja"
                              required
                              error={errors.contract_start_date?.message}
                            >
                              <Controller
                                control={control}
                                name="contract_start_date"
                                render={({ field }) => (
                                  <DatePicker
                                    value={field.value || ''}
                                    onChange={field.onChange}
                                  />
                                )}
                              />
                            </FormField>
                            <FormField
                              label="Berakhir Perjanjian Kerja"
                              required
                              error={errors.contract_end_date?.message}
                            >
                              <Controller
                                control={control}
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

                          <div className="grid sm:grid-cols-2 gap-4">
                            <FormField label="Jadwal KGB PPPK Berikutnya">
                              <Controller
                                control={control}
                                name="next_kgb_date"
                                render={({ field }) => (
                                  <DatePicker
                                    value={field.value || ''}
                                    onChange={field.onChange}
                                  />
                                )}
                              />
                            </FormField>
                            <FormField label="Nomor STR / Sertifikat (Opsional)">
                              <Input
                                placeholder="Jika tenaga kesehatan/pendidik"
                                {...register('credential_number')}
                              />
                            </FormField>
                          </div>
                        </>
                      )}

                      {category === 'pppk_paruh_waktu' && (
                        <>
                          <div className="grid sm:grid-cols-3 gap-4">
                            <FormField
                              label="Jam Kerja / Minggu (4–37)"
                              required
                              error={errors.work_hours_per_week?.message}
                            >
                              <Input
                                type="number"
                                min={4}
                                max={37}
                                className="tabular-nums"
                                {...register('work_hours_per_week')}
                              />
                            </FormField>

                            <FormField label="Nomor Kontrak Tahunan">
                              <Input
                                placeholder="cth: PK-PW/2026/0021"
                                {...register('contract_number')}
                              />
                            </FormField>

                            <FormField label="Status Transisi ke PPPK Penuh">
                              <Controller
                                control={control}
                                name="transition_status"
                                render={({ field }) => (
                                  <Select
                                    value={field.value || 'none'}
                                    onValueChange={field.onChange}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {TRANSITION_STATUS_OPTIONS.map((t) => (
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
                          </div>

                          <div className="grid sm:grid-cols-2 gap-4">
                            <FormField
                              label="Mulai Kontrak Tahunan"
                              required
                              error={errors.contract_start_date?.message}
                            >
                              <Controller
                                control={control}
                                name="contract_start_date"
                                render={({ field }) => (
                                  <DatePicker
                                    value={field.value || ''}
                                    onChange={field.onChange}
                                  />
                                )}
                              />
                            </FormField>
                            <FormField
                              label="Berakhir Kontrak Tahunan"
                              required
                              error={errors.contract_end_date?.message}
                            >
                              <Controller
                                control={control}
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

                          <FormField label="Jadwal Kerja / Shift Paruh Waktu">
                            <Input
                              placeholder="cth: Senin–Kamis, 08:00–14:00 (24 jam/minggu)"
                              {...register('work_schedule_note')}
                            />
                          </FormField>
                        </>
                      )}

                      {category === 'blud' && (
                        <>
                          <div className="grid sm:grid-cols-2 gap-4">
                            <FormField
                              label="Jenis Kepegawaian BLUD"
                              required
                              error={errors.blud_employment_type?.message}
                            >
                              <Controller
                                control={control}
                                name="blud_employment_type"
                                render={({ field }) => (
                                  <Select
                                    value={field.value || 'kontrak_blud'}
                                    onValueChange={field.onChange}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {BLUD_TYPE_OPTIONS.map((opt) => (
                                        <SelectItem
                                          key={opt.value}
                                          value={opt.value}
                                        >
                                          {opt.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </FormField>

                            <FormField label="Nomor SK / PKWT BLUD">
                              <Input
                                placeholder="cth: PKWT-BLUD/2026/0155"
                                {...register('contract_number')}
                              />
                            </FormField>
                          </div>

                          {watched?.blud_employment_type === 'kontrak_blud' && (
                            <div className="grid sm:grid-cols-2 gap-4">
                              <FormField
                                label="Mulai PKWT BLUD"
                                required
                                error={errors.contract_start_date?.message}
                              >
                                <Controller
                                  control={control}
                                  name="contract_start_date"
                                  render={({ field }) => (
                                    <DatePicker
                                      value={field.value || ''}
                                      onChange={field.onChange}
                                    />
                                  )}
                                />
                              </FormField>
                              <FormField
                                label="Berakhir PKWT BLUD"
                                required
                                error={errors.contract_end_date?.message}
                              >
                                <Controller
                                  control={control}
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

                          <div className="grid sm:grid-cols-2 gap-4">
                            <FormField label="Nomor STR / SIP / Kredensial">
                              <Input
                                placeholder="cth: STR-32114013241990"
                                {...register('credential_number')}
                              />
                            </FormField>
                            <FormField label="Masa Berlaku STR / SIP">
                              <Controller
                                control={control}
                                name="credential_expires_at"
                                render={({ field }) => (
                                  <DatePicker
                                    value={field.value || ''}
                                    onChange={field.onChange}
                                  />
                                )}
                              />
                            </FormField>
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>

                  {/* 4. Remunerasi */}
                  <Card className="rounded-md">
                    <CardHeader className="min-h-[38px] bg-accent/50">
                      <CardTitle className="text-2sm">
                        Remunerasi &amp; Sumber Pembiayaan (
                        {category === 'blud'
                          ? 'Pendapatan Operasional BLUD'
                          : 'APBD'}
                        )
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      <div
                        className={
                          category === 'blud'
                            ? 'grid sm:grid-cols-3 gap-4'
                            : 'grid sm:grid-cols-2 gap-4'
                        }
                      >
                        <FormField
                          label={
                            category === 'pppk_paruh_waktu'
                              ? 'Upah Paruh Waktu / Bln'
                              : category === 'blud'
                                ? 'Gaji Tetap BLUD / Bln'
                                : 'Gaji Pokok / Bln'
                          }
                          required
                          error={errors.base_salary?.message}
                        >
                          <Controller
                            control={control}
                            name="base_salary"
                            render={({ field }) => (
                              <CurrencyInput
                                value={field.value}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                              />
                            )}
                          />
                        </FormField>

                        <FormField
                          label={
                            category === 'blud'
                              ? 'Tunjangan Jabatan / Tetap'
                              : 'TPP / Tunjangan'
                          }
                          error={errors.allowance_amount?.message}
                        >
                          <Controller
                            control={control}
                            name="allowance_amount"
                            render={({ field }) => (
                              <CurrencyInput
                                value={field.value}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                              />
                            )}
                          />
                        </FormField>

                        {category === 'blud' && (
                          <FormField
                            label="Jasa Pelayanan / Insentif BLUD"
                            error={errors.service_incentive?.message}
                          >
                            <Controller
                              control={control}
                              name="service_incentive"
                              render={({ field }) => (
                                <CurrencyInput
                                  value={field.value}
                                  onChange={field.onChange}
                                  onBlur={field.onBlur}
                                />
                              )}
                            />
                          </FormField>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* 5. Auto-Provisioning Akun Login `users` (Keputusan #3 — saat Create) */}
                  {!isEdit && (
                    <Card className="rounded-md">
                      <CardHeader className="min-h-[38px] bg-accent/50">
                        <CardTitle className="text-2sm">
                          Akun Login Sistem Otomatis (users)
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-3">
                        <p className="text-xs text-muted-foreground">
                          Menyimpan pegawai baru akan secara otomatis membuat
                          akun login pada modul RBAC menggunakan Email Dinas di
                          atas dan menyinkronkan status aktifnya.
                        </p>
                        <div className="grid sm:grid-cols-2 gap-4">
                          <FormField
                            label="Role RBAC Awal"
                            error={errors.account_role_id?.message}
                          >
                            <Controller
                              control={control}
                              name="account_role_id"
                              render={({ field }) => (
                                <Select
                                  value={field.value ? String(field.value) : ''}
                                  onValueChange={(v) =>
                                    field.onChange(Number(v))
                                  }
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Pilih role awal" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {roles.map((r) => (
                                      <SelectItem key={r.id} value={String(r.id)}>
                                        {r.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </FormField>

                          <FormField
                            label="Kata Sandi Awal (Opsional)"
                            htmlFor="emp-acc-pwd"
                            description="Kosongkan untuk generate sandi aman otomatis."
                            error={errors.account_password?.message}
                          >
                            <Input
                              id="emp-acc-pwd"
                              type="password"
                              placeholder="Kosongkan = auto-generate"
                              {...register('account_password')}
                            />
                          </FormField>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* Right Column: Live Key-Value Summary Sidebar (exact DESIGN.md pattern) */}
                <div className="w-full shrink-0 md:w-[320px] lg:w-[340px] py-5 md:ps-5 space-y-5">
                  <Card className="rounded-md">
                    <CardHeader className="min-h-[38px] bg-accent/50">
                      <CardTitle className="text-2sm">
                        Ringkasan Profil
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      {[
                        {
                          label: 'Kategori',
                          value: (
                            <Badge
                              variant={catMeta?.variant || 'secondary'}
                              appearance="light"
                              size="sm"
                            >
                              {catMeta?.shortLabel}
                            </Badge>
                          ),
                        },
                        {
                          label: category === 'blud' ? 'ID BLUD' : 'NIP / NI',
                          value: formatNip(
                            category === 'blud'
                              ? watched?.employee_number
                              : watched?.nip,
                          ),
                        },
                        {
                          label: 'Nama',
                          value: watched?.full_name || '-',
                        },
                        {
                          label: 'Unit Kerja',
                          value: selectedUnit?.short_name || '-',
                        },
                        {
                          label: 'Sumber Dana',
                          value:
                            category === 'blud' ? 'Pendapatan BLUD' : 'APBD',
                        },
                        ...(category === 'pns'
                          ? [
                              {
                                label: 'Estimasi Pensiun BUP',
                                value: estimatedBup
                                  ? formatDate(estimatedBup)
                                  : 'Isi Tgl Lahir',
                              },
                            ]
                          : category === 'pppk_paruh_waktu'
                            ? [
                                {
                                  label: 'Jam Kerja',
                                  value: `${watched?.work_hours_per_week || 0} jam/minggu`,
                                },
                              ]
                            : []),
                        ...(!isEdit
                          ? [
                              {
                                label: 'Akun Login Otomatis',
                                value: selectedRole?.name || 'Operator',
                              },
                            ]
                          : []),
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="text-2sm text-secondary-foreground">
                            {row.label}
                          </span>
                          <span className="text-2sm font-medium text-foreground truncate max-w-[175px] text-right">
                            {row.value}
                          </span>
                        </div>
                      ))}

                      <Separator className="my-3" />

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-secondary-foreground">
                          Total Remunerasi / Bln
                        </span>
                        <span className="text-sm font-semibold text-foreground tabular-nums">
                          {formatCurrency(totalRemuneration)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-md">
                    <CardHeader className="min-h-[38px] bg-accent/50">
                      <CardTitle className="text-2sm">
                        Ketentuan Kategori Aktif
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-2 text-xs text-muted-foreground leading-relaxed">
                      <p className="font-medium text-foreground">
                        {catMeta?.label}
                      </p>
                      <p>{catMeta?.description}</p>
                      {!isEdit && (
                        <p className="text-secondary-foreground pt-1">
                          Status akun login otomatis mengikuti status
                          kepegawaian (nonaktif / pensiun langsung mencabut sesi
                          Sanctum).
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </form>
            </ScrollArea>
          </SheetBody>

          <SheetFooter className="flex-row border-t not-only-of-type:justify-between items-center p-5 border-border gap-2">
            <span className="text-xs text-muted-foreground">
              {isEdit
                ? 'Perubahan nama, email, OPD, dan status otomatis tersinkron ke akun login.'
                : 'Akun login (users) + role RBAC dibuat otomatis dalam 1 transaksi database.'}
            </span>
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => onOpenChange?.(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                form={FORM_ID}
                variant="mono"
                disabled={isSubmitting}
              >
                {isSubmitting && (
                  <LoaderCircleIcon className="size-4 animate-spin" />
                )}
                {isEdit ? 'Simpan Perubahan' : 'Simpan & Buat Akun'}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Dialog Kredensial Akun Login Otomatis (Ditampilkan 1x saat Create) */}
      <Dialog
        open={Boolean(provisionedInfo)}
        onOpenChange={(o) => !o && setProvisionedInfo(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary" />
              Akun Login Pegawai Berhasil Dibuat
            </DialogTitle>
            <DialogDescription>
              Akun login telah otomatis didaftarkan ke modul RBAC. Salin kata
              sandi awal berikut karena hanya ditampilkan satu kali.
            </DialogDescription>
          </DialogHeader>

          {provisionedInfo && (
            <div className="rounded-md border border-border bg-accent/40 p-4 space-y-2.5 text-2sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-secondary-foreground">Email Login</span>
                <span className="font-medium text-foreground">
                  {provisionedInfo.email}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-2">
                <span className="text-secondary-foreground">Role RBAC</span>
                <Badge variant="primary" appearance="light" size="sm">
                  {provisionedInfo.role_name}
                </Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-2">
                <span className="text-secondary-foreground">
                  Kata Sandi Awal
                </span>
                <code className="rounded bg-background border border-border px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                  {provisionedInfo.plain_password}
                </code>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handleCopyCredentials}>
              {copiedPwd ? (
                <Check className="size-4 text-green-500" />
              ) : (
                <Copy className="size-4" />
              )}
              {copiedPwd ? 'Tersalin' : 'Salin Kredensial'}
            </Button>
            <Button variant="mono" onClick={() => setProvisionedInfo(null)}>
              Selesai
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
