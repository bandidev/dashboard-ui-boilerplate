import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircle2,
  KeyRound,
  LoaderCircleIcon,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { AsyncCombobox, DatePicker, FormField } from '@/components/common';
import { Badge, BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { formatDateTime, formatNip } from '@/lib/format';
import { toAbsoluteUrl } from '@/lib/helpers';
import { useWorkspace } from '@/providers/workspace-context';
import { applyServerErrorsToForm } from '@/services/api-client';
import {
  useCreateUserMutation,
  useRbacPermissionsQuery,
  useRbacRolesQuery,
  useRbacUserDetailQuery,
  useRevokeUserTokensMutation,
  useUpdateUserMutation,
} from '../hooks/use-rbac';
import {
  buildUserAccessSchema,
  computeEffectivePermissionsPreview,
} from '../schemas/rbac.schema';

const FORM_ID = 'metronic-rbac-user-access-form';

function toDateInputValue(isoString) {
  if (!isoString) return '';
  return String(isoString).slice(0, 10);
}

/**
 * Authentic Metronic 2-column Split User Access & Role Assignment Sheet
 * aligned strictly with `DESIGN.md`, `CustomerDetailsSheet`, and `ProductFormSheet` (`1080px`).
 */
export function UserAccessSheet({ open, onOpenChange, userId, canManage }) {
  const isEdit = Boolean(userId);
  const { orgUnits } = useWorkspace();
  const [innerTab, setInnerTab] = useState('profile');

  const { data: userDetail, isLoading: detailLoading } = useRbacUserDetailQuery(
    userId,
    open && isEdit,
  );
  const { data: roles = [] } = useRbacRolesQuery({}, { enabled: open });
  const { data: permCatalog } = useRbacPermissionsQuery({}, { enabled: open });

  const createMutation = useCreateUserMutation();
  const updateMutation = useUpdateUserMutation();
  const revokeMutation = useRevokeUserTokensMutation();

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const permissionsList = useMemo(() => permCatalog?.data || [], [permCatalog]);
  const modulesCatalog = useMemo(
    () => permCatalog?.modules || [],
    [permCatalog],
  );

  const unitOptions = useMemo(
    () =>
      orgUnits
        .filter((u) => u.id !== 'all')
        .map((u) => ({
          value: String(u.id),
          label: `${u.code} — ${u.name}`,
          description: u.shortName,
        })),
    [orgUnits],
  );

  const permissionOptions = useMemo(
    () =>
      permissionsList.map((p) => ({
        value: String(p.id),
        label: `${p.display_name} (${p.slug})`,
        description: p.module,
      })),
    [permissionsList],
  );

  const defaultRoleId = useMemo(() => {
    const op = roles.find((r) => r.slug === 'operator');
    return op?.id || roles[0]?.id || 1;
  }, [roles]);

  const schema = useMemo(() => buildUserAccessSchema(isEdit), [isEdit]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      nip: '',
      email: '',
      org_unit_id: Number(unitOptions[0]?.value || 1),
      password: '',
      is_active: true,
      role_assignments: [
        { role_id: defaultRoleId, org_unit_id: null, expires_at: '' },
      ],
      permission_overrides: [],
    },
  });

  const {
    fields: roleFields,
    append: appendRole,
    remove: removeRole,
  } = useFieldArray({ control, name: 'role_assignments' });

  const {
    fields: overrideFields,
    append: appendOverride,
    remove: removeOverride,
  } = useFieldArray({ control, name: 'permission_overrides' });

  const watched = useWatch({ control });

  useUnsavedChanges(open && isDirty);

  useEffect(() => {
    if (!open) return;
    setInnerTab('profile');

    if (isEdit && userDetail) {
      reset({
        name: userDetail.name || '',
        nip: userDetail.nip || '',
        email: userDetail.email || '',
        org_unit_id:
          userDetail.org_unit_id || Number(unitOptions[0]?.value || 1),
        password: '',
        is_active: Boolean(userDetail.is_active),
        role_assignments:
          (userDetail.role_assignments || []).length > 0
            ? userDetail.role_assignments.map((a) => ({
                role_id: a.role_id,
                org_unit_id: a.org_unit_id ?? null,
                expires_at: toDateInputValue(a.expires_at),
              }))
            : [{ role_id: defaultRoleId, org_unit_id: null, expires_at: '' }],
        permission_overrides: (userDetail.permission_overrides || []).map(
          (o) => ({
            permission_id: o.permission_id,
            effect: o.effect === 'deny' ? 'deny' : 'allow',
            reason: o.reason || '',
            expires_at: toDateInputValue(o.expires_at),
          }),
        ),
      });
    } else if (!isEdit) {
      reset({
        name: '',
        nip: '',
        email: '',
        org_unit_id: Number(unitOptions[0]?.value || 1),
        password: '',
        is_active: true,
        role_assignments: [
          { role_id: defaultRoleId, org_unit_id: null, expires_at: '' },
        ],
        permission_overrides: [],
      });
    }
  }, [open, isEdit, userDetail, defaultRoleId, unitOptions, reset]);

  const effectivePreview = useMemo(
    () =>
      computeEffectivePermissionsPreview({
        roleAssignments: watched?.role_assignments || [],
        permissionOverrides: watched?.permission_overrides || [],
        rolesCatalog: roles,
        permissionsCatalog: permissionsList,
      }),
    [
      watched?.role_assignments,
      watched?.permission_overrides,
      roles,
      permissionsList,
    ],
  );

  const onSubmit = async (values) => {
    const payload = {
      name: values.name,
      nip: values.nip || null,
      email: values.email,
      org_unit_id: Number(values.org_unit_id),
      is_active: Boolean(values.is_active),
      ...(values.password ? { password: values.password } : {}),
      role_assignments: (values.role_assignments || []).map((r) => ({
        role_id: Number(r.role_id),
        org_unit_id: r.org_unit_id ? Number(r.org_unit_id) : null,
        expires_at: r.expires_at || null,
      })),
      permission_overrides: (values.permission_overrides || []).map((o) => ({
        permission_id: Number(o.permission_id),
        effect: o.effect,
        reason: o.reason || null,
        expires_at: o.expires_at || null,
      })),
    };

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: userId, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      onOpenChange?.(false);
    } catch (error) {
      applyServerErrorsToForm(error, setError);
    }
  };

  const activeTokens = userDetail?.active_tokens || [];
  const selectedOrgUnit = orgUnits.find(
    (u) => String(u.id) === String(watched?.org_unit_id),
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 w-[min(1080px,calc(100vw-2.5rem))] sm:max-w-none inset-5 border start-auto h-auto rounded-lg p-0 [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="border-b py-3.5 px-5 border-border">
          <SheetTitle className="font-medium">
            {isEdit
              ? 'Detail & Penugasan Akses Pengguna'
              : 'Tambah Pengguna Baru'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody className="p-0 grow">
          {isEdit && detailLoading ? (
            <div className="flex items-center justify-center h-[420px] gap-2 text-sm text-muted-foreground">
              <LoaderCircleIcon className="size-4 animate-spin" />
              Memuat profil, penugasan role, dan sesi aktif...
            </div>
          ) : (
            <>
              {/* Hero Strip (exact CustomerDetailsSheet pattern) */}
              <div className="flex justify-between items-center flex-wrap gap-3 border-b border-border px-5 py-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  {isEdit && userDetail && (
                    <img
                      src={toAbsoluteUrl(
                        userDetail.avatar || '/media/avatars/300-2.png',
                      )}
                      alt={userDetail.name}
                      className="size-10 rounded-full object-cover border border-border shrink-0"
                    />
                  )}
                  <div className="flex flex-col gap-2 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="lg:text-[22px] font-semibold text-foreground leading-none truncate">
                        {watched?.name ||
                          userDetail?.name ||
                          'Pengguna Instansi Baru'}
                      </span>
                      <Badge
                        size="sm"
                        variant={watched?.is_active ? 'success' : 'destructive'}
                        appearance="light"
                      >
                        {watched?.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </div>
                    <div className="flex items-center flex-wrap gap-2 text-2sm">
                      <span className="font-normal text-muted-foreground">
                        Email:
                      </span>
                      <span className="font-medium text-foreground">
                        {watched?.email || userDetail?.email || '-'}
                      </span>
                      <BadgeDot className="bg-muted-foreground size-1" />
                      <span className="font-normal text-muted-foreground">
                        Unit Kerja:
                      </span>
                      <span className="font-medium text-foreground">
                        {selectedOrgUnit?.code ||
                          userDetail?.org_unit?.code ||
                          '-'}
                      </span>
                      {(watched?.nip || userDetail?.nip) && (
                        <>
                          <BadgeDot className="bg-muted-foreground size-1" />
                          <span className="font-normal text-muted-foreground">
                            NIP:
                          </span>
                          <span className="font-medium text-foreground tabular-nums">
                            {formatNip(watched?.nip || userDetail?.nip)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSubmitting}
                    onClick={() => onOpenChange?.(false)}
                  >
                    Batal
                  </Button>
                  {canManage && (
                    <Button
                      type="submit"
                      form={FORM_ID}
                      variant="mono"
                      disabled={isSubmitting}
                    >
                      {isSubmitting && (
                        <LoaderCircleIcon className="size-4 animate-spin" />
                      )}
                      {isEdit ? 'Simpan Perubahan' : 'Simpan Pengguna'}
                    </Button>
                  )}
                </div>
              </div>

              <ScrollArea
                className="flex flex-col h-[calc(100dvh-16.2rem)] mx-1.5"
                viewportClassName="[&>div]:h-full [&>div>div]:h-full"
              >
                <form
                  id={FORM_ID}
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                  className="flex flex-wrap md:flex-nowrap px-3.5 grow"
                >
                  {/* Left Main Column with Boxed Tabs (exact CustomerDetailsSheet / SettingsSheet pattern) */}
                  <div className="grow md:border-e border-border md:pe-5 py-5 min-w-0">
                    <Tabs
                      value={innerTab}
                      onValueChange={setInnerTab}
                      className="space-y-4"
                    >
                      <TabsList className="inline-flex w-auto grow-0 border border-border/80 bg-muted/80">
                        <TabsTrigger value="profile">Profil & OPD</TabsTrigger>
                        <TabsTrigger value="roles">
                          Penugasan Role ({roleFields.length})
                        </TabsTrigger>
                        <TabsTrigger value="overrides">
                          Override & Sesi ({overrideFields.length})
                        </TabsTrigger>
                      </TabsList>

                      {/* TAB 1: Profile & OPD */}
                      <TabsContent value="profile" className="mt-0 space-y-5">
                        <Card className="rounded-md">
                          <CardHeader className="min-h-[38px] bg-accent/50">
                            <CardTitle className="text-2sm">
                              Identitas Pegawai / Pengguna
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-4 space-y-3">
                            <div className="grid sm:grid-cols-2 gap-4">
                              <FormField
                                label="Nama Lengkap & Gelar"
                                htmlFor="user-name"
                                required
                                error={errors.name?.message}
                              >
                                <Input
                                  id="user-name"
                                  placeholder="cth: Rina Kartika, S.AP"
                                  disabled={!canManage}
                                  aria-invalid={Boolean(errors.name)}
                                  {...register('name')}
                                />
                              </FormField>

                              <FormField
                                label="NIP (18 Digit)"
                                htmlFor="user-nip"
                                error={errors.nip?.message}
                              >
                                <Input
                                  id="user-nip"
                                  placeholder="199105142019032011"
                                  disabled={!canManage}
                                  className="tabular-nums"
                                  aria-invalid={Boolean(errors.nip)}
                                  {...register('nip')}
                                />
                              </FormField>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4">
                              <FormField
                                label="Email Instansi"
                                htmlFor="user-email"
                                required
                                error={errors.email?.message}
                              >
                                <Input
                                  id="user-email"
                                  type="email"
                                  placeholder="nama@instansi.go.id"
                                  disabled={!canManage}
                                  aria-invalid={Boolean(errors.email)}
                                  {...register('email')}
                                />
                              </FormField>

                              <FormField
                                label={
                                  isEdit
                                    ? 'Reset Kata Sandi (Opsional)'
                                    : 'Kata Sandi Awal'
                                }
                                htmlFor="user-password"
                                required={!isEdit}
                                error={errors.password?.message}
                              >
                                <Input
                                  id="user-password"
                                  type="password"
                                  placeholder={
                                    isEdit
                                      ? 'Kosongkan jika tidak diubah'
                                      : 'Minimal 8 karakter'
                                  }
                                  disabled={!canManage}
                                  aria-invalid={Boolean(errors.password)}
                                  {...register('password')}
                                />
                              </FormField>
                            </div>

                            <FormField
                              label="Unit Kerja / Perangkat Daerah (OPD) Induk"
                              required
                              error={errors.org_unit_id?.message}
                            >
                              <Controller
                                control={control}
                                name="org_unit_id"
                                render={({ field }) => (
                                  <AsyncCombobox
                                    value={String(field.value || '')}
                                    onChange={(val) =>
                                      field.onChange(Number(val))
                                    }
                                    options={unitOptions}
                                    disabled={!canManage}
                                    placeholder="Pilih OPD induk..."
                                    searchPlaceholder="Cari kode atau nama OPD..."
                                  />
                                )}
                              />
                            </FormField>

                            <Separator className="my-1" />

                            <div className="flex items-center justify-between gap-3 pt-1">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-2sm font-medium text-foreground">
                                  Status Akun Aktif
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  Menonaktifkan akun akan langsung mencabut
                                  seluruh sesi Sanctum yang sedang berjalan.
                                </span>
                              </div>
                              <Controller
                                control={control}
                                name="is_active"
                                render={({ field }) => (
                                  <Switch
                                    size="sm"
                                    checked={Boolean(field.value)}
                                    disabled={!canManage}
                                    onCheckedChange={field.onChange}
                                  />
                                )}
                              />
                            </div>
                          </CardContent>
                        </Card>
                      </TabsContent>

                      {/* TAB 2: Scoped & Plt./Plh. Role Assignments */}
                      <TabsContent value="roles" className="mt-0 space-y-5">
                        <Card className="rounded-md">
                          <CardHeader className="min-h-[38px] bg-accent/50 flex-row items-center justify-between gap-2">
                            <CardTitle className="text-2sm">
                              Penugasan Role (Multi-OPD & Plt./Plh.)
                            </CardTitle>
                            {canManage && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  appendRole({
                                    role_id: defaultRoleId,
                                    org_unit_id: null,
                                    expires_at: '',
                                  })
                                }
                              >
                                <Plus className="size-3.5" />
                                Tambah Role
                              </Button>
                            )}
                          </CardHeader>
                          <CardContent className="pt-4 space-y-3">
                            {errors.role_assignments?.message && (
                              <p className="text-xs text-destructive">
                                {errors.role_assignments.message}
                              </p>
                            )}
                            {errors.roles?.message && (
                              <p className="text-xs text-destructive">
                                {errors.roles.message}
                              </p>
                            )}

                            {roleFields.map((fieldItem, idx) => (
                              <div
                                key={fieldItem.id}
                                className="rounded-md border border-border p-3.5 space-y-3"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-medium text-secondary-foreground">
                                    Penugasan #{idx + 1}
                                  </span>
                                  {canManage && roleFields.length > 1 && (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      className="h-6 px-2 text-xs text-destructive hover:text-destructive"
                                      onClick={() => removeRole(idx)}
                                    >
                                      <Trash2 className="size-3.5" />
                                      Hapus
                                    </Button>
                                  )}
                                </div>

                                <div className="grid sm:grid-cols-3 gap-3">
                                  <FormField
                                    label="Role"
                                    required
                                    error={
                                      errors.role_assignments?.[idx]?.role_id
                                        ?.message
                                    }
                                  >
                                    <Controller
                                      control={control}
                                      name={`role_assignments.${idx}.role_id`}
                                      render={({ field }) => (
                                        <Select
                                          value={String(field.value || '')}
                                          onValueChange={(v) =>
                                            field.onChange(Number(v))
                                          }
                                          disabled={!canManage}
                                          indicatorPosition="right"
                                        >
                                          <SelectTrigger>
                                            <SelectValue placeholder="Pilih role" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {roles.map((r) => (
                                              <SelectItem
                                                key={r.id}
                                                value={String(r.id)}
                                              >
                                                {r.name}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      )}
                                    />
                                  </FormField>

                                  <FormField
                                    label="Lingkup OPD"
                                    description="Kosong = Global lintas OPD."
                                  >
                                    <Controller
                                      control={control}
                                      name={`role_assignments.${idx}.org_unit_id`}
                                      render={({ field }) => (
                                        <Select
                                          value={
                                            field.value
                                              ? String(field.value)
                                              : 'global'
                                          }
                                          onValueChange={(v) =>
                                            field.onChange(
                                              v === 'global' ? null : Number(v),
                                            )
                                          }
                                          disabled={!canManage}
                                          indicatorPosition="right"
                                        >
                                          <SelectTrigger>
                                            <SelectValue />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="global">
                                              Global (Semua OPD)
                                            </SelectItem>
                                            {orgUnits
                                              .filter((u) => u.id !== 'all')
                                              .map((u) => (
                                                <SelectItem
                                                  key={u.id}
                                                  value={String(u.id)}
                                                >
                                                  {u.code} — {u.shortName}
                                                </SelectItem>
                                              ))}
                                          </SelectContent>
                                        </Select>
                                      )}
                                    />
                                  </FormField>

                                  <FormField
                                    label="Berlaku Hingga (Plt./Plh.)"
                                    description="Kosong = permanen."
                                  >
                                    <Controller
                                      control={control}
                                      name={`role_assignments.${idx}.expires_at`}
                                      render={({ field }) => (
                                        <DatePicker
                                          value={field.value || ''}
                                          onChange={field.onChange}
                                          disabled={!canManage}
                                          placeholder="Permanen"
                                        />
                                      )}
                                    />
                                  </FormField>
                                </div>
                              </div>
                            ))}
                          </CardContent>
                        </Card>
                      </TabsContent>

                      {/* TAB 3: Direct Overrides & Active Sanctum Sessions */}
                      <TabsContent value="overrides" className="mt-0 space-y-5">
                        <Card className="rounded-md">
                          <CardHeader className="min-h-[38px] bg-accent/50 flex-row items-center justify-between gap-2">
                            <CardTitle className="text-2sm">
                              Override Izin Langsung (Allow / Deny)
                            </CardTitle>
                            {canManage && permissionsList.length > 0 && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  appendOverride({
                                    permission_id: permissionsList[0].id,
                                    effect: 'allow',
                                    reason: '',
                                    expires_at: '',
                                  })
                                }
                              >
                                <Plus className="size-3.5" />
                                Tambah Override
                              </Button>
                            )}
                          </CardHeader>
                          <CardContent className="pt-4 space-y-3">
                            {overrideFields.length === 0 ? (
                              <p className="text-2sm text-muted-foreground">
                                Belum ada pengecualian izin langsung. Gunakan{' '}
                                <span className="font-medium text-foreground">
                                  Allow
                                </span>{' '}
                                untuk menambah hak khusus atau{' '}
                                <span className="font-medium text-foreground">
                                  Deny
                                </span>{' '}
                                untuk memblokir izin tertentu tanpa membuat role
                                baru.
                              </p>
                            ) : (
                              overrideFields.map((fieldItem, idx) => (
                                <div
                                  key={fieldItem.id}
                                  className="rounded-md border border-border p-3.5 space-y-3"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-secondary-foreground">
                                      Override #{idx + 1}
                                    </span>
                                    {canManage && (
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className="h-6 px-2 text-xs text-destructive hover:text-destructive"
                                        onClick={() => removeOverride(idx)}
                                      >
                                        <Trash2 className="size-3.5" />
                                        Hapus
                                      </Button>
                                    )}
                                  </div>

                                  <div className="grid sm:grid-cols-3 gap-3">
                                    <FormField
                                      label="Kode Izin"
                                      required
                                      className="sm:col-span-2"
                                    >
                                      <Controller
                                        control={control}
                                        name={`permission_overrides.${idx}.permission_id`}
                                        render={({ field }) => (
                                          <AsyncCombobox
                                            value={String(field.value || '')}
                                            onChange={(v) =>
                                              field.onChange(Number(v))
                                            }
                                            options={permissionOptions}
                                            disabled={!canManage}
                                            placeholder="Pilih izin..."
                                            searchPlaceholder="Cari slug atau nama izin..."
                                          />
                                        )}
                                      />
                                    </FormField>

                                    <FormField label="Efek" required>
                                      <Controller
                                        control={control}
                                        name={`permission_overrides.${idx}.effect`}
                                        render={({ field }) => (
                                          <Select
                                            value={field.value}
                                            onValueChange={field.onChange}
                                            disabled={!canManage}
                                            indicatorPosition="right"
                                          >
                                            <SelectTrigger>
                                              <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                              <SelectItem value="allow">
                                                Izinkan (Allow)
                                              </SelectItem>
                                              <SelectItem value="deny">
                                                Tolak (Deny)
                                              </SelectItem>
                                            </SelectContent>
                                          </Select>
                                        )}
                                      />
                                    </FormField>
                                  </div>

                                  <div className="grid sm:grid-cols-3 gap-3">
                                    <FormField
                                      label="Alasan / Nomor SK"
                                      className="sm:col-span-2"
                                    >
                                      <Input
                                        placeholder="cth: Penugasan khusus tim audit semester I"
                                        disabled={!canManage}
                                        {...register(
                                          `permission_overrides.${idx}.reason`,
                                        )}
                                      />
                                    </FormField>
                                    <FormField label="Berlaku Hingga">
                                      <Controller
                                        control={control}
                                        name={`permission_overrides.${idx}.expires_at`}
                                        render={({ field }) => (
                                          <DatePicker
                                            value={field.value || ''}
                                            onChange={field.onChange}
                                            disabled={!canManage}
                                            placeholder="Permanen"
                                          />
                                        )}
                                      />
                                    </FormField>
                                  </div>
                                </div>
                              ))
                            )}
                          </CardContent>
                        </Card>

                        {isEdit && (
                          <Card className="rounded-md">
                            <CardHeader className="min-h-[38px] bg-accent/50 flex-row items-center justify-between gap-2">
                              <CardTitle className="text-2sm">
                                Sesi Sanctum Aktif ({activeTokens.length})
                              </CardTitle>
                              {canManage && activeTokens.length > 0 && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="text-destructive"
                                  disabled={revokeMutation.isPending}
                                  onClick={() =>
                                    revokeMutation.mutate({ id: userId })
                                  }
                                >
                                  <KeyRound className="size-3.5" />
                                  Cabut Semua
                                </Button>
                              )}
                            </CardHeader>
                            <CardContent className="pt-4">
                              {activeTokens.length === 0 ? (
                                <p className="text-2sm text-muted-foreground">
                                  Tidak ada token API / sesi aktif saat ini.
                                </p>
                              ) : (
                                <div className="space-y-2.5">
                                  {activeTokens.map((tok) => (
                                    <div
                                      key={tok.id}
                                      className="flex items-center justify-between gap-2 rounded-md border border-border px-3.5 py-2.5"
                                    >
                                      <div className="flex flex-col gap-0.5 min-w-0">
                                        <span className="text-2sm font-medium text-foreground">
                                          {tok.name} #{tok.id}
                                        </span>
                                        <span className="text-xs text-muted-foreground tabular-nums">
                                          Terakhir dipakai:{' '}
                                          {tok.last_used_at
                                            ? formatDateTime(tok.last_used_at)
                                            : 'Baru dibuat'}
                                        </span>
                                      </div>
                                      {canManage && (
                                        <Button
                                          type="button"
                                          size="sm"
                                          variant="ghost"
                                          className="text-destructive hover:text-destructive"
                                          disabled={revokeMutation.isPending}
                                          onClick={() =>
                                            revokeMutation.mutate({
                                              id: userId,
                                              tokenId: tok.id,
                                            })
                                          }
                                        >
                                          Cabut
                                        </Button>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )}
                      </TabsContent>
                    </Tabs>
                  </div>

                  {/* Right Sidebar Column (exact OrderDetailsSheet / DocumentFormSheet summary card pattern) */}
                  <div className="w-full shrink-0 md:w-[320px] lg:w-[340px] py-5 md:ps-5 space-y-5">
                    <Card className="rounded-md">
                      <CardHeader className="min-h-[38px] bg-accent/50">
                        <CardTitle className="text-2sm">
                          Ringkasan Izin Efektif
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-3">
                        {effectivePreview.isSuperadmin ? (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-2sm font-medium text-primary">
                              <CheckCircle2 className="size-4 shrink-0" />
                              Akses Penuh Wildcard (*)
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                              Pengguna memegang role{' '}
                              <span className="font-medium text-foreground">
                                Super Administrator
                              </span>{' '}
                              aktif sehingga memiliki seluruh izin sistem.
                            </p>
                          </div>
                        ) : (
                          <>
                            <div className="space-y-2.5">
                              {[
                                {
                                  label: 'Izin Efektif Aktif',
                                  value: effectivePreview.effective.length,
                                  tone: 'text-foreground',
                                },
                                {
                                  label: 'Override Allow (+)',
                                  value: `+${effectivePreview.directAllows.length}`,
                                  tone: 'text-green-600 dark:text-green-400',
                                },
                                {
                                  label: 'Override Deny (-)',
                                  value: `-${effectivePreview.directDenies.length}`,
                                  tone: 'text-destructive',
                                },
                              ].map((row) => (
                                <div
                                  key={row.label}
                                  className="flex items-center justify-between gap-2"
                                >
                                  <span className="text-2sm text-secondary-foreground">
                                    {row.label}
                                  </span>
                                  <span
                                    className={`text-2sm font-semibold tabular-nums ${row.tone}`}
                                  >
                                    {row.value}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <Separator className="my-3" />

                            <div className="space-y-3 max-h-[360px] overflow-y-auto pe-1">
                              {modulesCatalog.map((mod) => {
                                const tracked = mod.permissions.filter(
                                  (p) => effectivePreview.sources[p.slug],
                                );
                                if (tracked.length === 0) return null;

                                return (
                                  <div key={mod.key} className="space-y-1.5">
                                    <span className="text-xs font-medium text-foreground">
                                      {mod.label}
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                      {tracked.map((perm) => {
                                        const src =
                                          effectivePreview.sources[perm.slug];
                                        if (src.effect === 'deny') {
                                          return (
                                            <Badge
                                              key={perm.slug}
                                              variant="destructive"
                                              appearance="light"
                                              size="sm"
                                              className="line-through"
                                              title={`Ditolak (Deny)${src.reason ? `: ${src.reason}` : ''}`}
                                            >
                                              <XCircle className="size-3" />
                                              {perm.slug}
                                            </Badge>
                                          );
                                        }
                                        if (src.effect === 'allow') {
                                          return (
                                            <Badge
                                              key={perm.slug}
                                              variant="success"
                                              appearance="light"
                                              size="sm"
                                              title={`Diizinkan langsung (Allow)${src.reason ? `: ${src.reason}` : ''}`}
                                            >
                                              +{perm.slug}
                                            </Badge>
                                          );
                                        }
                                        return (
                                          <Badge
                                            key={perm.slug}
                                            variant="secondary"
                                            appearance="light"
                                            size="sm"
                                            title={`Dari role: ${src.roles.join(', ')}`}
                                          >
                                            {perm.slug}
                                          </Badge>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}

                              {Object.keys(effectivePreview.sources).length ===
                                0 && (
                                <p className="text-xs text-muted-foreground">
                                  Pilih minimal satu role aktif untuk melihat
                                  kalkulasi izin efektif.
                                </p>
                              )}
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </form>
              </ScrollArea>
            </>
          )}
        </SheetBody>

        <SheetFooter className="flex-row border-t not-only-of-type:justify-between items-center p-5 border-border gap-2">
          <span className="text-xs text-muted-foreground">
            Prioritas resolusi:{' '}
            <span className="font-medium text-foreground">
              Superadmin &gt; Deny &gt; Allow &gt; Role
            </span>
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange?.(false)}
            >
              Batal
            </Button>
            {canManage && (
              <Button
                type="submit"
                form={FORM_ID}
                variant="mono"
                disabled={isSubmitting}
              >
                {isSubmitting && (
                  <LoaderCircleIcon className="size-4 animate-spin" />
                )}
                {isEdit ? 'Simpan Perubahan' : 'Simpan Pengguna'}
              </Button>
            )}
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
