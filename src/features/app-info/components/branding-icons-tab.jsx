import { useState } from 'react';
import { LoaderCircleIcon, RotateCcw, Upload } from 'lucide-react';
import { Controller, useWatch } from 'react-hook-form';
import { Can } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import {
  useResetAppAssetMutation,
  useUploadAppAssetMutation,
} from '../hooks/use-app-info';
import { BRANDING_SLOTS } from '../schemas/app-info.schema';
import { SettingsRow, SettingsSectionCard } from './settings-section-card';

const DEFAULT_FALLBACKS = {
  logo_light: '/media/app/default-logo.svg',
  logo_dark: '/media/app/default-logo-dark.svg',
  logo_mini: '/media/app/mini-logo.svg',
  favicon: '/media/app/favicon.ico',
};

function resolvePreviewUrl(value, slot) {
  const target = value || DEFAULT_FALLBACKS[slot];
  if (!target) return '';
  return target.startsWith('/uploads/') || /^https?:\/\//i.test(target)
    ? target
    : toAbsoluteUrl(target);
}

export function BrandingIconsTab({ form, canManage }) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;

  const watchedValues = useWatch({ control });
  const uploadMutation = useUploadAppAssetMutation();
  const resetMutation = useResetAppAssetMutation();
  const [busySlot, setBusySlot] = useState(null);

  const handleFileChange = async (slotDef, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setBusySlot(slotDef.slot);
    try {
      const res = await uploadMutation.mutateAsync({
        slot: slotDef.slot,
        file,
      });
      const updatedUrl = res?.profile?.[slotDef.field];
      if (updatedUrl) {
        setValue(slotDef.field, updatedUrl, { shouldDirty: false });
      }
    } finally {
      setBusySlot(null);
    }
  };

  const handleResetSlot = async (slotDef) => {
    setBusySlot(slotDef.slot);
    try {
      const res = await resetMutation.mutateAsync(slotDef.slot);
      const updatedUrl = res?.profile?.[slotDef.field];
      if (updatedUrl) {
        setValue(slotDef.field, updatedUrl, { shouldDirty: false });
      }
    } finally {
      setBusySlot(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Card 1: Logo & Ikon Aplikasi (canonical basics.jsx logo uploader pattern) */}
      <SettingsSectionCard title="Logo & Ikon Aplikasi">
        {BRANDING_SLOTS.map((slotDef, idx) => {
          const currentUrl = watchedValues?.[slotDef.field] || '';
          const previewUrl = resolvePreviewUrl(currentUrl, slotDef.slot);
          const isSquare =
            slotDef.slot === 'logo_mini' || slotDef.slot === 'favicon';
          const isBusy = busySlot === slotDef.slot;
          const inputId = `branding-upload-${slotDef.slot}`;

          return (
            <div key={slotDef.slot}>
              <SettingsRow
                label={slotDef.label}
                htmlFor={slotDef.field}
                description={slotDef.description}
                align="start"
                error={errors[slotDef.field]?.message}
              >
                <div className="space-y-3">
                  <div className="flex items-center flex-wrap gap-2.5">
                    <div
                      className={cn(
                        'border border-border/70 rounded-lg flex items-center justify-center overflow-hidden shrink-0',
                        slotDef.previewBg,
                        isSquare
                          ? 'w-[56px] h-[56px] p-2'
                          : 'h-[56px] min-w-[140px] max-w-[200px] px-3.5',
                      )}
                    >
                      <img
                        src={previewUrl}
                        alt={slotDef.label}
                        className={cn(
                          'object-contain',
                          isSquare
                            ? 'max-h-[34px] max-w-[34px]'
                            : 'max-h-[26px] max-w-full',
                        )}
                      />
                    </div>

                    <Can permission="settings.app.manage">
                      <input
                        id={inputId}
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,.svg,.ico,image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
                        className="hidden"
                        disabled={isBusy}
                        onChange={(e) => handleFileChange(slotDef, e)}
                      />
                      <label htmlFor={inputId}>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          asChild
                          disabled={isBusy}
                        >
                          <span className="cursor-pointer">
                            {isBusy ? (
                              <LoaderCircleIcon className="size-3.5 animate-spin" />
                            ) : (
                              <Upload className="size-3.5" />
                            )}
                            Upload File
                          </span>
                        </Button>
                      </label>

                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() => handleResetSlot(slotDef)}
                      >
                        <RotateCcw className="size-3.5" />
                        Reset Default
                      </Button>
                    </Can>
                  </div>

                  <div className="space-y-1">
                    <Input
                      id={slotDef.field}
                      disabled={!canManage}
                      placeholder={DEFAULT_FALLBACKS[slotDef.slot]}
                      className="text-xs font-mono"
                      {...register(slotDef.field)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Format PNG, SVG, JPG, WEBP, atau ICO (maks. 2 MB), atau
                      masukkan path/URL aset kustom secara langsung.
                    </p>
                  </div>
                </div>
              </SettingsRow>
              {idx < BRANDING_SLOTS.length - 1 && <Separator className="mt-5" />}
            </div>
          );
        })}
      </SettingsSectionCard>

      {/* Card 2: Tema Sidebar & Halaman Login */}
      <SettingsSectionCard title="Tema Sidebar & Halaman Login">
        <SettingsRow
          label="Tema Sidebar Bawaan"
          htmlFor="default_sidebar_theme"
          description="Menentukan warna sidebar default pada seluruh modul enterprise."
          error={errors.default_sidebar_theme?.message}
        >
          <Controller
            control={control}
            name="default_sidebar_theme"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={!canManage}
              >
                <SelectTrigger id="default_sidebar_theme">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">
                    Light Sidebar (Standar Metronic)
                  </SelectItem>
                  <SelectItem value="dark">
                    Dark Sidebar (Kontras Gelap)
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Judul Panel Halaman Login"
          htmlFor="auth_headline"
          description="Headline utama yang tampil di sisi kanan layar login."
          error={errors.auth_headline?.message}
        >
          <Input
            id="auth_headline"
            disabled={!canManage}
            placeholder="Portal Layanan Terpadu Instansi"
            {...register('auth_headline')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Deskripsi Panel Halaman Login"
          htmlFor="auth_description"
          description="Teks pengantar pada panel branded layar otentikasi."
          align="start"
          error={errors.auth_description?.message}
        >
          <Textarea
            id="auth_description"
            rows={3}
            disabled={!canManage}
            placeholder="Akses aman dan terintegrasi untuk seluruh unit organisasi..."
            {...register('auth_description')}
          />
        </SettingsRow>
      </SettingsSectionCard>
    </div>
  );
}
