import { Controller, useWatch } from 'react-hook-form';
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
import {
  ANNOUNCEMENT_VARIANTS,
  DATE_FORMAT_OPTIONS,
  LOCALE_OPTIONS,
  TIMEZONE_OPTIONS,
} from '../schemas/app-info.schema';
import { SettingsRow, SettingsSectionCard } from './settings-section-card';

export function OperationsLocaleTab({ form, canManage }) {
  const {
    register,
    control,
    formState: { errors },
  } = form;

  const announcementEnabled = useWatch({
    control,
    name: 'announcement_enabled',
  });
  const maintenanceMode = useWatch({ control, name: 'maintenance_mode' });

  return (
    <div className="space-y-5">
      {/* Card 1: Lokalisasi & Format Regional (preferences.jsx pattern) */}
      <SettingsSectionCard title="Lokalisasi & Format Regional">
        <SettingsRow
          label="Zona Waktu Default"
          htmlFor="timezone"
          description="Digunakan untuk stempel waktu audit, jadwal, dan laporan."
          required
          error={errors.timezone?.message}
        >
          <Controller
            control={control}
            name="timezone"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={!canManage}
              >
                <SelectTrigger id="timezone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Bahasa & Locale Antarmuka"
          htmlFor="locale"
          description="Standar pemformatan angka, tanggal, dan bahasa baku."
          required
          error={errors.locale?.message}
        >
          <Controller
            control={control}
            name="locale"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={!canManage}
              >
                <SelectTrigger id="locale">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LOCALE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Format Tanggal & Mata Uang"
          htmlFor="date_format"
          description="Pola tampilan tanggal dan kode mata uang standar."
          error={errors.date_format?.message || errors.currency_code?.message}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Controller
              control={control}
              name="date_format"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!canManage}
                >
                  <SelectTrigger id="date_format">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DATE_FORMAT_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />

            <Controller
              control={control}
              name="currency_code"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!canManage}
                >
                  <SelectTrigger id="currency_code">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IDR">IDR — Rupiah (Rp)</SelectItem>
                    <SelectItem value="USD">USD — US Dollar ($)</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </SettingsRow>
      </SettingsSectionCard>

      {/* Card 2: Pengumuman, Pemeliharaan & Kebijakan Sesi (ai-features.jsx pattern) */}
      <SettingsSectionCard title="Pengumuman Sistem, Pemeliharaan & Kebijakan Sesi">
        <SettingsRow
          label="Banner Pengumuman Sistem"
          htmlFor="announcement_enabled"
          description="Tampilkan bilah notifikasi global di bagian atas seluruh modul enterprise."
          align="start"
          error={errors.announcement_text?.message}
        >
          <div className="space-y-3">
            <Controller
              control={control}
              name="announcement_enabled"
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <Switch
                    id="announcement_enabled"
                    size="sm"
                    disabled={!canManage}
                    checked={Boolean(field.value)}
                    onCheckedChange={field.onChange}
                  />
                  <Label
                    htmlFor="announcement_enabled"
                    className="text-2sm font-normal"
                  >
                    {field.value ? 'Aktif (Ditampilkan)' : 'Nonaktif'}
                  </Label>
                </div>
              )}
            />

            {announcementEnabled && (
              <div className="space-y-2.5 pt-1">
                <Controller
                  control={control}
                  name="announcement_variant"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={!canManage}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ANNOUNCEMENT_VARIANTS.map((v) => (
                          <SelectItem key={v.value} value={v.value}>
                            {v.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <Textarea
                  rows={2}
                  disabled={!canManage}
                  placeholder="cth: Batas akhir pemutakhiran data kepegawaian triwulan IV tanggal 30 November pukul 16:00 WIB."
                  {...register('announcement_text')}
                />
              </div>
            )}
          </div>
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Mode Pemeliharaan (Maintenance)"
          htmlFor="maintenance_mode"
          description="Menampilkan peringatan pemeliharaan terjadwal pada seluruh pengguna."
          align="start"
          error={errors.maintenance_message?.message}
        >
          <div className="space-y-3">
            <Controller
              control={control}
              name="maintenance_mode"
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <Switch
                    id="maintenance_mode"
                    size="sm"
                    disabled={!canManage}
                    checked={Boolean(field.value)}
                    onCheckedChange={field.onChange}
                  />
                  <Label
                    htmlFor="maintenance_mode"
                    className="text-2sm font-normal"
                  >
                    {field.value ? 'Mode Pemeliharaan Aktif' : 'Layanan Normal'}
                  </Label>
                </div>
              )}
            />

            {maintenanceMode && (
              <Textarea
                rows={2}
                disabled={!canManage}
                placeholder="Sistem sedang dalam pemeliharaan terjadwal. Beberapa perubahan data mungkin dibatasi sementara."
                {...register('maintenance_message')}
              />
            )}
          </div>
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Registrasi Mandiri (Self-Registration)"
          htmlFor="allow_self_registration"
          description="Mengizinkan pendaftaran akun baru langsung melalui endpoint /auth/register."
          align="start"
        >
          <div className="space-y-1.5">
            <Controller
              control={control}
              name="allow_self_registration"
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <Switch
                    id="allow_self_registration"
                    size="sm"
                    disabled={!canManage}
                    checked={Boolean(field.value)}
                    onCheckedChange={field.onChange}
                  />
                  <Label
                    htmlFor="allow_self_registration"
                    className="text-2sm font-normal"
                  >
                    {field.value
                      ? 'Diizinkan (Publik)'
                      : 'Ditutup (Hanya via Admin / SIMPEG)'}
                  </Label>
                </div>
              )}
            />
            <p className="text-xs text-muted-foreground">
              Saat dinonaktifkan, permintaan registrasi mandiri akan ditolak
              oleh API Laravel (HTTP 403).
            </p>
          </div>
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Batas Waktu Sesi & Retensi Audit"
          htmlFor="session_timeout_minutes"
          description="Durasi sesi idle (menit) dan masa simpan log audit (hari)."
          error={
            errors.session_timeout_minutes?.message ||
            errors.audit_retention_days?.message
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label
                htmlFor="session_timeout_minutes"
                className="text-xs font-medium text-muted-foreground"
              >
                Timeout Sesi (menit)
              </Label>
              <Input
                id="session_timeout_minutes"
                type="number"
                min={15}
                max={1440}
                disabled={!canManage}
                className="tabular-nums"
                {...register('session_timeout_minutes')}
              />
            </div>
            <div className="space-y-1">
              <Label
                htmlFor="audit_retention_days"
                className="text-xs font-medium text-muted-foreground"
              >
                Retensi Audit Log (hari)
              </Label>
              <Input
                id="audit_retention_days"
                type="number"
                min={30}
                max={3650}
                disabled={!canManage}
                className="tabular-nums"
                {...register('audit_retention_days')}
              />
            </div>
          </div>
        </SettingsRow>
      </SettingsSectionCard>
    </div>
  );
}
