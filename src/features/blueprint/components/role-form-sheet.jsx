import { useEffect, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircleIcon, Lock, Search, X } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { FormField, HexagonBadge } from '@/components/common';
import { Badge, BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, InputWrapper } from '@/components/ui/input';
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
import { Textarea } from '@/components/ui/textarea';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { cn } from '@/lib/utils';
import { applyServerErrorsToForm } from '@/services/api-client';
import {
  useCreateRoleMutation,
  useRbacPermissionsQuery,
  useUpdateRoleMutation,
} from '../hooks/use-rbac';
import {
  ROLE_COLOR_OPTIONS,
  ROLE_ICON_OPTIONS,
  ROLE_SCOPE_OPTIONS,
  roleSchema,
  slugifyRoleName,
} from '../schemas/rbac.schema';
import { getRoleIconComponent, getRoleVisual } from './role-visuals';

const FORM_ID = 'metronic-rbac-role-form';

const SUPERADMIN_LOCKED_SLUGS = new Set([
  'rbac.roles.view',
  'rbac.roles.manage',
  'rbac.permissions.view',
  'rbac.permissions.manage',
  'rbac.users.view',
  'rbac.users.manage',
  'audit.logs.view',
]);

/**
 * Authentic Metronic 2-column Split Sheet aligned strictly with `DESIGN.md`
 * and `ProductFormSheet` / `CustomerDetailsSheet` (`1080px`).
 */
export function RoleFormSheet({ open, onOpenChange, role }) {
  const isEdit = Boolean(role?.id);
  const isSystem = Boolean(role?.is_system);
  const isSuperadmin = role?.slug === 'superadmin';

  const [permSearch, setPermSearch] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const searchInputRef = useRef(null);

  const { data: permCatalog } = useRbacPermissionsQuery({}, { enabled: open });
  const modules = useMemo(() => permCatalog?.modules || [], [permCatalog]);
  const allPermissions = useMemo(() => permCatalog?.data || [], [permCatalog]);

  const createMutation = useCreateRoleMutation();
  const updateMutation = useUpdateRoleMutation();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      scope: 'org_unit',
      color: 'blue',
      icon: 'shield-check',
      permissions: [],
    },
  });

  const watched = useWatch({ control });
  const selectedPermissions = useMemo(
    () => watched?.permissions || [],
    [watched?.permissions],
  );

  useUnsavedChanges(open && isDirty);

  useEffect(() => {
    if (!open) return;
    setSlugTouched(Boolean(role?.id));
    setPermSearch('');
    reset({
      name: role?.name || '',
      slug: role?.slug || '',
      description: role?.description || '',
      scope: role?.scope || 'org_unit',
      color: role?.color || 'blue',
      icon: role?.icon || 'shield-check',
      permissions: Array.isArray(role?.permissions) ? role.permissions : [],
    });
  }, [open, role, reset]);

  const filteredModules = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    if (!q) return modules;
    return modules
      .map((mod) => ({
        ...mod,
        permissions: mod.permissions.filter(
          (p) =>
            p.slug.toLowerCase().includes(q) ||
            (p.display_name || '').toLowerCase().includes(q) ||
            (p.description || '').toLowerCase().includes(q) ||
            mod.label.toLowerCase().includes(q),
        ),
      }))
      .filter((mod) => mod.permissions.length > 0);
  }, [modules, permSearch]);

  const togglePermission = (slug, checked) => {
    if (isSuperadmin && !checked && SUPERADMIN_LOCKED_SLUGS.has(slug)) {
      return;
    }
    const next = checked
      ? Array.from(new Set([...selectedPermissions, slug]))
      : selectedPermissions.filter((s) => s !== slug);
    setValue('permissions', next, { shouldDirty: true, shouldValidate: true });
  };

  const toggleModuleAll = (modPermissions, checked) => {
    const slugs = modPermissions.map((p) => p.slug);
    let next;
    if (checked) {
      next = Array.from(new Set([...selectedPermissions, ...slugs]));
    } else {
      next = selectedPermissions.filter(
        (s) =>
          !slugs.includes(s) || (isSuperadmin && SUPERADMIN_LOCKED_SLUGS.has(s)),
      );
    }
    setValue('permissions', next, { shouldDirty: true, shouldValidate: true });
  };

  const onSubmit = async (values) => {
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: role.id, payload: values });
      } else {
        await createMutation.mutateAsync(values);
      }
      onOpenChange?.(false);
    } catch (error) {
      applyServerErrorsToForm(error, setError);
    }
  };

  const previewVisual = getRoleVisual({
    color: watched?.color,
    icon: watched?.icon,
    slug: watched?.slug,
  });
  const PreviewIcon = previewVisual.Icon;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 w-[min(1080px,calc(100vw-2.5rem))] sm:max-w-none inset-5 border start-auto h-auto rounded-lg p-0 [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="border-b py-3.5 px-5 border-border">
          <SheetTitle className="font-medium">
            {isEdit ? 'Ubah Role & Matriks Izin' : 'Tambah Role Baru'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody className="p-0 grow">
          {/* Hero Sub-Header Strip (exact CustomerDetailsSheet pattern) */}
          <div className="flex justify-between items-center flex-wrap gap-3 border-b border-border px-5 py-4">
            <div className="flex flex-col gap-2 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="lg:text-[22px] font-semibold text-foreground leading-none truncate">
                  {watched?.name || role?.name || 'Role Instansi Baru'}
                </span>
                <Badge
                  size="sm"
                  variant={isSystem ? 'info' : 'secondary'}
                  appearance="light"
                >
                  {isSystem ? 'Sistem' : 'Kustom'}
                </Badge>
              </div>
              <div className="flex items-center flex-wrap gap-2 text-2sm">
                <span className="font-normal text-muted-foreground">Slug:</span>
                <span className="font-medium text-foreground">
                  {watched?.slug || '-'}
                </span>
                <BadgeDot className="bg-muted-foreground size-1" />
                <span className="font-normal text-muted-foreground">
                  Lingkup:
                </span>
                <span className="font-medium text-foreground">
                  {watched?.scope === 'global' ? 'Global' : 'Per OPD'}
                </span>
                <BadgeDot className="bg-muted-foreground size-1" />
                <span className="font-normal text-muted-foreground">Izin:</span>
                <span className="font-medium text-foreground tabular-nums">
                  {selectedPermissions.length} / {allPermissions.length}
                </span>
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
              <Button
                type="submit"
                form={FORM_ID}
                variant="mono"
                disabled={isSubmitting}
              >
                {isSubmitting && (
                  <LoaderCircleIcon className="size-4 animate-spin" />
                )}
                {isEdit ? 'Simpan Perubahan' : 'Buat Role'}
              </Button>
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
              {/* Left Column */}
              <div className="grow md:border-e border-border md:pe-5 space-y-5 py-5 min-w-0">
                <Card className="rounded-md">
                  <CardHeader className="min-h-[38px] bg-accent/50">
                    <CardTitle className="text-2sm">Identitas Role</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        label="Nama Role"
                        htmlFor="role-name"
                        required
                        error={errors.name?.message}
                      >
                        <Input
                          id="role-name"
                          placeholder="cth: Bendahara Pengeluaran"
                          aria-invalid={Boolean(errors.name)}
                          {...register('name', {
                            onChange: (e) => {
                              if (!isEdit && !slugTouched) {
                                setValue('slug', slugifyRoleName(e.target.value), {
                                  shouldValidate: true,
                                });
                              }
                            },
                          })}
                        />
                      </FormField>

                      <FormField
                        label="Slug Kode Role"
                        htmlFor="role-slug"
                        required
                        description={
                          isSystem
                            ? 'Slug role sistem terkunci demi integritas kode.'
                            : 'Huruf kecil & garis bawah, cth: bendahara_opd.'
                        }
                        error={errors.slug?.message}
                      >
                        <Input
                          id="role-slug"
                          placeholder="bendahara_pengeluaran"
                          disabled={isSystem}
                          aria-invalid={Boolean(errors.slug)}
                          {...register('slug', {
                            onChange: () => setSlugTouched(true),
                          })}
                        />
                      </FormField>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        label="Lingkup Penugasan"
                        required
                        error={errors.scope?.message}
                      >
                        <Controller
                          control={control}
                          name="scope"
                          render={({ field }) => (
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                              indicatorPosition="right"
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Pilih lingkup" />
                              </SelectTrigger>
                              <SelectContent>
                                {ROLE_SCOPE_OPTIONS.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </FormField>

                      <FormField
                        label="Warna Badge"
                        error={errors.color?.message}
                      >
                        <Controller
                          control={control}
                          name="color"
                          render={({ field }) => (
                            <div className="flex items-center gap-2 h-8.5">
                              {ROLE_COLOR_OPTIONS.map((opt) => {
                                const selected = field.value === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    title={opt.label}
                                    onClick={() => field.onChange(opt.value)}
                                    className={cn(
                                      'size-7 rounded-md border flex items-center justify-center transition-all cursor-pointer',
                                      selected
                                        ? 'border-foreground ring-2 ring-ring/40'
                                        : 'border-border hover:border-muted-foreground',
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        'size-3.5 rounded-full',
                                        opt.dotClass,
                                      )}
                                    />
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        />
                      </FormField>
                    </div>

                    <FormField label="Ikon Role" error={errors.icon?.message}>
                      <Controller
                        control={control}
                        name="icon"
                        render={({ field }) => (
                          <div className="flex flex-wrap gap-2">
                            {ROLE_ICON_OPTIONS.map((opt) => {
                              const IconComp = getRoleIconComponent(opt.value);
                              const selected = field.value === opt.value;
                              return (
                                <Button
                                  key={opt.value}
                                  type="button"
                                  size="sm"
                                  variant={selected ? 'mono' : 'outline'}
                                  onClick={() => field.onChange(opt.value)}
                                >
                                  <IconComp className="size-3.5" />
                                  {opt.label}
                                </Button>
                              );
                            })}
                          </div>
                        )}
                      />
                    </FormField>

                    <FormField
                      label="Deskripsi Tugas & Kewenangan"
                      htmlFor="role-desc"
                      error={errors.description?.message}
                    >
                      <Textarea
                        id="role-desc"
                        rows={2}
                        placeholder="Jelaskan tanggung jawab dan batasan kewenangan role ini..."
                        {...register('description')}
                      />
                    </FormField>
                  </CardContent>
                </Card>

                {/* Grouped Permission Selector */}
                <Card className="rounded-md">
                  <CardHeader className="min-h-[38px] bg-accent/50 flex-row items-center justify-between gap-2 py-2">
                    <CardTitle className="text-2sm">
                      Pemilihan Hak Akses per Modul
                    </CardTitle>
                    <div className="w-52">
                      <InputWrapper variant="sm" className="bg-background">
                        <Search />
                        <Input
                          ref={searchInputRef}
                          placeholder="Cari izin atau modul..."
                          value={permSearch}
                          onChange={(e) => setPermSearch(e.target.value)}
                        />
                        {permSearch !== '' && (
                          <Button
                            type="button"
                            variant="dim"
                            size="sm"
                            className="-me-2.5"
                            onClick={() => {
                              setPermSearch('');
                              searchInputRef.current?.focus();
                            }}
                          >
                            <X size={14} />
                          </Button>
                        )}
                      </InputWrapper>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3.5">
                    {errors.permissions?.message && (
                      <p className="text-xs text-destructive">
                        {errors.permissions.message}
                      </p>
                    )}

                    {filteredModules.map((mod) => {
                      const modSlugs = mod.permissions.map((p) => p.slug);
                      const checkedCount = modSlugs.filter((s) =>
                        selectedPermissions.includes(s),
                      ).length;
                      const allChecked =
                        modSlugs.length > 0 && checkedCount === modSlugs.length;

                      return (
                        <div
                          key={mod.key}
                          className="rounded-md border border-border overflow-hidden"
                        >
                          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-accent/40 border-b border-border">
                            <div className="flex items-center gap-2.5">
                              <Checkbox
                                id={`mod-all-${mod.key}`}
                                checked={allChecked}
                                onCheckedChange={(val) =>
                                  toggleModuleAll(mod.permissions, val === true)
                                }
                              />
                              <Label
                                htmlFor={`mod-all-${mod.key}`}
                                className="text-2sm font-medium text-foreground cursor-pointer"
                              >
                                {mod.label}
                              </Label>
                            </div>
                            <Badge variant="secondary" appearance="light" size="sm">
                              {checkedCount} / {modSlugs.length}
                            </Badge>
                          </div>

                          <div className="grid sm:grid-cols-2 gap-2.5 p-3.5">
                            {mod.permissions.map((perm) => {
                              const isChecked = selectedPermissions.includes(
                                perm.slug,
                              );
                              const isLocked =
                                isSuperadmin &&
                                SUPERADMIN_LOCKED_SLUGS.has(perm.slug);

                              return (
                                <label
                                  key={perm.id}
                                  htmlFor={`role-perm-${perm.id}`}
                                  className={cn(
                                    'flex items-start gap-2.5 rounded-md border p-2.5 transition-colors cursor-pointer',
                                    isChecked
                                      ? 'border-primary/40 bg-primary/5'
                                      : 'border-border/70 hover:bg-accent/30',
                                    isLocked && 'opacity-80 cursor-not-allowed',
                                  )}
                                >
                                  <Checkbox
                                    id={`role-perm-${perm.id}`}
                                    checked={isChecked}
                                    disabled={isLocked}
                                    onCheckedChange={(val) =>
                                      togglePermission(perm.slug, val === true)
                                    }
                                    className="mt-0.5"
                                  />
                                  <div className="flex flex-col gap-0.5 min-w-0">
                                    <span className="text-xs font-medium text-foreground flex items-center gap-1">
                                      <span className="truncate">
                                        {perm.display_name}
                                      </span>
                                      {isLocked && (
                                        <Lock className="size-3 text-muted-foreground shrink-0" />
                                      )}
                                    </span>
                                    <span className="text-xs text-muted-foreground truncate">
                                      {perm.slug}
                                    </span>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>

              {/* Right Column: Live Metronic Card Preview & Summary */}
              <div className="w-full shrink-0 md:w-[320px] lg:w-[340px] py-5 md:ps-5 space-y-5">
                <Card className="rounded-md">
                  <CardHeader className="min-h-[38px] bg-accent/50">
                    <CardTitle className="text-2sm">Pratinjau Kartu</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3.5">
                    <div className="flex items-center gap-2.5">
                      <HexagonBadge
                        size="size-[44px]"
                        stroke={previewVisual.stroke}
                        fill={previewVisual.fill}
                        badge={<PreviewIcon className={previewVisual.iconClass} />}
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="text-base font-medium text-mono truncate">
                          {watched?.name || 'Nama Role Baru'}
                        </span>
                        <span className="text-sm text-secondary-foreground truncate">
                          {isSystem ? 'Role sistem' : 'Role kustom'} •{' '}
                          {watched?.scope === 'global' ? 'Global' : 'Per OPD'}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-secondary-foreground leading-relaxed">
                      {watched?.description ||
                        'Deskripsi peran dan kewenangan akan tampil di kartu role.'}
                    </p>
                  </CardContent>
                </Card>

                <Card className="rounded-md">
                  <CardHeader className="min-h-[38px] bg-accent/50">
                    <CardTitle className="text-2sm">Distribusi per Modul</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-2.5">
                    {modules.map((mod) => {
                      const count = mod.permissions.filter((p) =>
                        selectedPermissions.includes(p.slug),
                      ).length;
                      return (
                        <div
                          key={mod.key}
                          className="flex items-center justify-between gap-2 text-2sm"
                        >
                          <span className="text-secondary-foreground truncate">
                            {mod.label}
                          </span>
                          <span className="font-medium text-foreground tabular-nums shrink-0">
                            {count}/{mod.permissions.length}
                          </span>
                        </div>
                      );
                    })}

                    <Separator className="my-3" />

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-foreground">
                        Total Izin Aktif
                      </span>
                      <span className="text-sm font-semibold text-foreground tabular-nums">
                        {selectedPermissions.length}
                      </span>
                    </div>
                    {isEdit && (
                      <p className="text-xs text-muted-foreground pt-1">
                        Perubahan langsung berlaku untuk{' '}
                        <span className="font-medium text-foreground">
                          {role?.users_count || 0} pengguna
                        </span>{' '}
                        dan tercatat di Audit Log.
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
            Perubahan role dicatat otomatis ke PostgreSQL <code>audit_logs</code>.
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
            <Button
              type="submit"
              form={FORM_ID}
              variant="mono"
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <LoaderCircleIcon className="size-4 animate-spin" />
              )}
              {isEdit ? 'Simpan Perubahan' : 'Buat Role'}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
