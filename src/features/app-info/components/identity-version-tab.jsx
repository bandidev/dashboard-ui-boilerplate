import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircleIcon, Plus, Trash2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { Can, ConfirmDialog, DatePicker, FormField } from '@/components/common';
import { Badge } from '@/components/ui/badge';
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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { formatDate } from '@/lib/format';
import { applyServerErrorsToForm } from '@/services/api-client';
import {
  useCreateReleaseMutation,
  useDeleteReleaseMutation,
} from '../hooks/use-app-info';
import {
  appReleaseSchema,
  ENVIRONMENT_OPTIONS,
  RELEASE_TYPE_META,
  RELEASE_TYPE_OPTIONS,
} from '../schemas/app-info.schema';
import { SettingsRow, SettingsSectionCard } from './settings-section-card';

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function IdentityVersionTab({ form, profile, canManage }) {
  const {
    register,
    control,
    formState: { errors },
  } = form;

  const [releaseDialogOpen, setReleaseDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const createRelease = useCreateReleaseMutation();
  const deleteRelease = useDeleteReleaseMutation();

  const releaseForm = useForm({
    resolver: zodResolver(appReleaseSchema),
    defaultValues: {
      version: '',
      title: '',
      release_type: 'minor',
      released_at: getTodayIso(),
      summary: '',
      highlights_text: '',
      is_current: true,
    },
  });

  const handleOpenReleaseDialog = () => {
    releaseForm.reset({
      version: '',
      title: '',
      release_type: 'minor',
      released_at: getTodayIso(),
      summary: '',
      highlights_text: '',
      is_current: true,
    });
    setReleaseDialogOpen(true);
  };

  const handleCreateRelease = async (values) => {
    const highlights = (values.highlights_text || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    try {
      await createRelease.mutateAsync({
        version: values.version,
        title: values.title,
        release_type: values.release_type,
        released_at: values.released_at,
        summary: values.summary || null,
        highlights,
        is_current: Boolean(values.is_current),
      });
      setReleaseDialogOpen(false);
    } catch (err) {
      applyServerErrorsToForm(err, releaseForm.setError);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRelease.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      // toast handled by mutation
    }
  };

  const releases = profile?.releases || [];

  return (
    <div className="space-y-5">
      {/* Card 1: Identitas Aplikasi */}
      <SettingsSectionCard title="Identitas Aplikasi">
        <SettingsRow
          label="Nama Aplikasi"
          htmlFor="app_name"
          description="Nama lengkap sistem yang tampil pada profil & dokumen."
          required
          error={errors.app_name?.message}
        >
          <Input
            id="app_name"
            disabled={!canManage}
            placeholder="Enterprise Instansi Boilerplate"
            {...register('app_name')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Nama Singkat / Akronim"
          htmlFor="app_short_name"
          description="Label ringkas untuk header sidebar & badge sistem."
          required
          error={errors.app_short_name?.message}
        >
          <Input
            id="app_short_name"
            disabled={!canManage}
            placeholder="E-INSTANSI"
            {...register('app_short_name')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Judul Tab Browser"
          htmlFor="browser_title"
          description="Suffix dinamis untuk <title> pada seluruh halaman enterprise."
          required
          error={errors.browser_title?.message}
        >
          <Input
            id="browser_title"
            disabled={!canManage}
            placeholder="Portal Enterprise Instansi"
            {...register('browser_title')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Tagline Aplikasi"
          htmlFor="app_tagline"
          description="Sub-judul singkat yang menjelaskan tujuan platform."
          error={errors.app_tagline?.message}
        >
          <Input
            id="app_tagline"
            disabled={!canManage}
            placeholder="Sistem Informasi Terpadu Pemerintahan & Instansi"
            {...register('app_tagline')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Deskripsi Aplikasi"
          htmlFor="app_description"
          description="Ringkasan ruang lingkup modul & tata kelola platform."
          align="start"
          error={errors.app_description?.message}
        >
          <Textarea
            id="app_description"
            rows={3}
            disabled={!canManage}
            placeholder="Jelaskan cakupan layanan dan modul utama aplikasi..."
            {...register('app_description')}
          />
        </SettingsRow>
      </SettingsSectionCard>

      {/* Card 2: Versi, Build & Lingkungan */}
      <SettingsSectionCard title="Versi, Build & Lingkungan">
        <SettingsRow
          label="Versi Aktif (SemVer)"
          htmlFor="app_version"
          description="Format Major.Minor.Patch (cth: 1.3.0 atau 2.0.0-rc.1)."
          required
          error={errors.app_version?.message}
        >
          <Input
            id="app_version"
            disabled={!canManage}
            placeholder="1.3.0"
            className="tabular-nums"
            {...register('app_version')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Nomor Build"
          htmlFor="build_number"
          description="Penanda build rilis atau tanggal kompilasi paket."
          error={errors.build_number?.message}
        >
          <Input
            id="build_number"
            disabled={!canManage}
            placeholder="2026.11.27"
            className="tabular-nums"
            {...register('build_number')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Tanggal Rilis"
          htmlFor="release_date"
          description="Tanggal resmi penerapan versi aktif di instansi."
          error={errors.release_date?.message}
        >
          <Controller
            control={control}
            name="release_date"
            render={({ field }) => (
              <DatePicker
                value={field.value}
                onChange={field.onChange}
                disabled={!canManage}
                placeholder="Pilih tanggal rilis"
              />
            )}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Badge Lingkungan"
          htmlFor="environment_badge"
          description="Indikator status environment yang tampil di ringkasan."
          required
          error={errors.environment_badge?.message}
        >
          <Controller
            control={control}
            name="environment_badge"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={!canManage}
              >
                <SelectTrigger id="environment_badge">
                  <SelectValue placeholder="Pilih lingkungan" />
                </SelectTrigger>
                <SelectContent>
                  {ENVIRONMENT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SettingsRow>
      </SettingsSectionCard>

      {/* Card 3: Riwayat Rilis & Changelog */}
      <SettingsSectionCard
        title={`Riwayat Rilis & Changelog (${releases.length})`}
        action={
          <Can permission="settings.app.manage">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleOpenReleaseDialog}
            >
              <Plus className="size-3.5" />
              Catat Rilis Baru
            </Button>
          </Can>
        }
      >
        {releases.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada catatan rilis versi yang tersimpan.
          </p>
        ) : (
          <div className="space-y-4">
            {releases.map((rel, idx) => {
              const typeMeta = RELEASE_TYPE_META[rel.release_type];
              return (
                <div key={rel.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="text-sm font-semibold text-foreground tabular-nums">
                          v{rel.version}
                        </span>
                        <Badge
                          size="sm"
                          variant={typeMeta?.variant || 'secondary'}
                          appearance="light"
                        >
                          {typeMeta?.label || rel.release_type}
                        </Badge>
                        {rel.is_current && (
                          <Badge size="sm" variant="success" appearance="light">
                            Versi Aktif
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {rel.released_at ? formatDate(rel.released_at) : '-'} •{' '}
                          {rel.created_by_name}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-foreground">
                        {rel.title}
                      </p>

                      {rel.summary && (
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {rel.summary}
                        </p>
                      )}

                      {Array.isArray(rel.highlights) &&
                        rel.highlights.length > 0 && (
                          <ul className="list-disc ps-4 space-y-0.5 text-xs text-secondary-foreground pt-1">
                            {rel.highlights.map((item, hIdx) => (
                              <li key={`${rel.id}-h-${hIdx}`}>{item}</li>
                            ))}
                          </ul>
                        )}
                    </div>

                    <Can permission="settings.app.manage">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        mode="icon"
                        disabled={rel.is_current}
                        title={
                          rel.is_current
                            ? 'Rilis aktif tidak dapat dihapus'
                            : 'Hapus catatan rilis'
                        }
                        onClick={() => setDeleteTarget(rel)}
                      >
                        <Trash2 className="size-4 text-muted-foreground" />
                      </Button>
                    </Can>
                  </div>
                  {idx < releases.length - 1 && <Separator className="mt-4" />}
                </div>
              );
            })}
          </div>
        )}
      </SettingsSectionCard>

      {/* Dialog: Catat Rilis Baru */}
      <Dialog open={releaseDialogOpen} onOpenChange={setReleaseDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Catat Rilis Versi Baru</DialogTitle>
            <DialogDescription>
              Tambahkan entri changelog baru. Jika ditandai sebagai versi aktif,
              nomor versi &amp; tanggal rilis aplikasi akan diperbarui otomatis.
            </DialogDescription>
          </DialogHeader>

          <form
            id="app-release-create-form"
            onSubmit={(e) => {
              e.stopPropagation();
              releaseForm.handleSubmit(handleCreateRelease)(e);
            }}
            className="space-y-4"
          >
            <DialogBody className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  label="Nomor Versi (SemVer)"
                  htmlFor="rel_version"
                  required
                  error={releaseForm.formState.errors.version?.message}
                >
                  <Input
                    id="rel_version"
                    placeholder="1.4.0"
                    className="tabular-nums"
                    {...releaseForm.register('version')}
                  />
                </FormField>

                <FormField
                  label="Tipe Rilis"
                  htmlFor="rel_type"
                  required
                  error={releaseForm.formState.errors.release_type?.message}
                >
                  <Controller
                    control={releaseForm.control}
                    name="release_type"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger id="rel_type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {RELEASE_TYPE_OPTIONS.map((opt) => (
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
                label="Judul Rilis"
                htmlFor="rel_title"
                required
                error={releaseForm.formState.errors.title?.message}
              >
                <Input
                  id="rel_title"
                  placeholder="cth: Penambahan Modul Perencanaan Strategis"
                  {...releaseForm.register('title')}
                />
              </FormField>

              <FormField
                label="Tanggal Rilis"
                htmlFor="rel_date"
                required
                error={releaseForm.formState.errors.released_at?.message}
              >
                <Controller
                  control={releaseForm.control}
                  name="released_at"
                  render={({ field }) => (
                    <DatePicker
                      value={field.value}
                      onChange={field.onChange}
                      clearable={false}
                    />
                  )}
                />
              </FormField>

              <FormField
                label="Ringkasan Perubahan"
                htmlFor="rel_summary"
                error={releaseForm.formState.errors.summary?.message}
              >
                <Textarea
                  id="rel_summary"
                  rows={2}
                  placeholder="Ringkasan singkat fitur atau perbaikan pada rilis ini..."
                  {...releaseForm.register('summary')}
                />
              </FormField>

              <FormField
                label="Poin Sorotan (1 baris = 1 poin)"
                htmlFor="rel_highlights"
                hint="Opsional. Pisahkan setiap poin perubahan dengan baris baru."
              >
                <Textarea
                  id="rel_highlights"
                  rows={3}
                  placeholder={
                    'Penambahan endpoint API v1 ...\nPerbaikan validasi formulir ...'
                  }
                  {...releaseForm.register('highlights_text')}
                />
              </FormField>

              <div className="flex items-center justify-between rounded-md border border-border bg-accent/30 px-3.5 py-2.5">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="rel_is_current"
                    className="text-xs font-medium"
                  >
                    Jadikan Versi Aktif Sekarang
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Sinkronkan langsung ke metadata versi aplikasi utama.
                  </p>
                </div>
                <Controller
                  control={releaseForm.control}
                  name="is_current"
                  render={({ field }) => (
                    <Switch
                      id="rel_is_current"
                      size="sm"
                      checked={Boolean(field.value)}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>
            </DialogBody>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReleaseDialogOpen(false)}
                disabled={createRelease.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="mono"
                disabled={createRelease.isPending}
              >
                {createRelease.isPending && (
                  <LoaderCircleIcon className="size-4 animate-spin" />
                )}
                Simpan Rilis
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Hapus Riwayat Rilis v${deleteTarget?.version || ''}?`}
        description="Entri changelog ini akan dihapus secara permanen dari riwayat rilis aplikasi."
        confirmLabel="Hapus Rilis"
        cancelLabel="Batal"
        loading={deleteRelease.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
