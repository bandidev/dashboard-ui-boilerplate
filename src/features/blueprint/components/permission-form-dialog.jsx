import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircleIcon } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { FormField } from '@/components/common';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { applyServerErrorsToForm } from '@/services/api-client';
import {
  useCreatePermissionMutation,
  useUpdatePermissionMutation,
} from '../hooks/use-rbac';
import {
  PERMISSION_ACTION_OPTIONS,
  PERMISSION_MODULE_OPTIONS,
  permissionSchema,
} from '../schemas/rbac.schema';

const FORM_ID = 'metronic-rbac-permission-form';

export function PermissionFormDialog({ open, onOpenChange, permission }) {
  const isEdit = Boolean(permission?.id);
  const isSystem = Boolean(permission?.is_system);

  const createMutation = useCreatePermissionMutation();
  const updateMutation = useUpdatePermissionMutation();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(permissionSchema),
    defaultValues: {
      slug: '',
      module: 'simpeg',
      display_name: '',
      action: 'view',
      description: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      slug: permission?.slug || '',
      module: permission?.module || 'simpeg',
      display_name: permission?.display_name || '',
      action: permission?.action || 'view',
      description: permission?.description || '',
    });
  }, [open, permission, reset]);

  const onSubmit = async (values) => {
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          id: permission.id,
          payload: values,
        });
      } else {
        await createMutation.mutateAsync(values);
      }
      onOpenChange?.(false);
    } catch (error) {
      applyServerErrorsToForm(error, setError);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="font-medium">
            {isEdit
              ? `Ubah Metadata Izin — ${permission.slug}`
              : 'Tambah Izin Kustom'}
          </DialogTitle>
          <DialogDescription>
            Daftarkan kode izin mengikuti konvensi{' '}
            <code>modul.resource.aksi</code> agar otomatis tampil di Matriks
            Hak Akses.
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <form
            id={FORM_ID}
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-3"
          >
            <FormField
              label="Slug Izin"
              htmlFor="perm-slug"
              required
              description={
                isEdit
                  ? 'Slug izin tidak dapat diubah setelah terdaftar.'
                  : 'Contoh: simpeg.cuti.approve atau keuangan.dpa.create'
              }
              error={errors.slug?.message}
            >
              <Input
                id="perm-slug"
                placeholder="simpeg.cuti.approve"
                disabled={isEdit}
                aria-invalid={Boolean(errors.slug)}
                {...register('slug')}
              />
            </FormField>

            <div className="grid sm:grid-cols-2 gap-4">
              <FormField
                label="Modul Instansi"
                required
                error={errors.module?.message}
              >
                <Controller
                  control={control}
                  name="module"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSystem}
                      indicatorPosition="right"
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih modul" />
                      </SelectTrigger>
                      <SelectContent>
                        {PERMISSION_MODULE_OPTIONS.map((opt) => (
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
                label="Kategori Aksi (Kolom Matriks)"
                required
                error={errors.action?.message}
              >
                <Controller
                  control={control}
                  name="action"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      indicatorPosition="right"
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih aksi" />
                      </SelectTrigger>
                      <SelectContent>
                        {PERMISSION_ACTION_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </div>

            <FormField
              label="Nama Tampilan"
              htmlFor="perm-display-name"
              required
              error={errors.display_name?.message}
            >
              <Input
                id="perm-display-name"
                placeholder="cth: Setujui Pengajuan Cuti ASN"
                aria-invalid={Boolean(errors.display_name)}
                {...register('display_name')}
              />
            </FormField>

            <FormField
              label="Keterangan"
              htmlFor="perm-desc"
              error={errors.description?.message}
            >
              <Textarea
                id="perm-desc"
                rows={2}
                placeholder="Penjelasan singkat tindakan yang diizinkan oleh kode izin ini..."
                {...register('description')}
              />
            </FormField>
          </form>
        </DialogBody>

        <DialogFooter>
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
            {isEdit ? 'Simpan Perubahan' : 'Simpan Izin'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
