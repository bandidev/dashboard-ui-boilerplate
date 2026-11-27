import { Globe, Mail, MessageSquare, Phone, Plus, Trash2 } from 'lucide-react';
import { useFieldArray } from 'react-hook-form';
import { Can } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input, InputAddon, InputGroup } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { SettingsRow, SettingsSectionCard } from './settings-section-card';

export function OrganizationContactTab({ form, canManage }) {
  const {
    register,
    control,
    formState: { errors },
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'footer_links',
  });

  return (
    <div className="space-y-5">
      {/* Card 1: Profil Instansi Induk / Satker */}
      <SettingsSectionCard title="Profil Instansi Induk / Satuan Kerja">
        <SettingsRow
          label="Nama Resmi Instansi"
          htmlFor="organization_name"
          description="Nama lengkap instansi pengelola aplikasi."
          required
          error={errors.organization_name?.message}
        >
          <Input
            id="organization_name"
            disabled={!canManage}
            placeholder="Pemerintah Daerah — Sekretariat Daerah"
            {...register('organization_name')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Nama Singkat Instansi"
          htmlFor="organization_short_name"
          description="Singkatan instansi untuk kop ringkas & footer."
          error={errors.organization_short_name?.message}
        >
          <Input
            id="organization_short_name"
            disabled={!canManage}
            placeholder="SETDA"
            {...register('organization_short_name')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Kode Satker & NPWP"
          htmlFor="organization_code"
          description="Identitas administratif dan perpajakan instansi."
          error={
            errors.organization_code?.message ||
            errors.organization_npwp?.message
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="organization_code"
              disabled={!canManage}
              placeholder="Kode Satker (cth: OPD-001)"
              {...register('organization_code')}
            />
            <Input
              id="organization_npwp"
              disabled={!canManage}
              placeholder="NPWP Instansi"
              className="tabular-nums"
              {...register('organization_npwp')}
            />
          </div>
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Alamat Kantor Resmi"
          htmlFor="organization_address"
          description="Alamat lengkap kantor pusat instansi."
          align="start"
          error={errors.organization_address?.message}
        >
          <Textarea
            id="organization_address"
            rows={2}
            disabled={!canManage}
            placeholder="Jl. Protokol Pemerintahan No. 1..."
            {...register('organization_address')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Website Resmi"
          htmlFor="organization_website"
          description="Tautan portal utama instansi (http:// atau https://)."
          error={errors.organization_website?.message}
        >
          <InputGroup>
            <InputAddon>
              <Globe className="size-4 text-muted-foreground" />
            </InputAddon>
            <Input
              id="organization_website"
              type="url"
              disabled={!canManage}
              placeholder="https://instansi.go.id"
              {...register('organization_website')}
            />
          </InputGroup>
        </SettingsRow>
      </SettingsSectionCard>

      {/* Card 2: Saluran Helpdesk & Dukungan (contact-cannels.jsx pattern) */}
      <SettingsSectionCard title="Saluran Helpdesk & Dukungan">
        <SettingsRow
          label="Email Helpdesk"
          htmlFor="support_email"
          description="Alamat email resmi layanan bantuan teknis pengguna."
          error={errors.support_email?.message}
        >
          <InputGroup>
            <InputAddon>
              <Mail className="size-4 text-muted-foreground" />
            </InputAddon>
            <Input
              id="support_email"
              type="email"
              disabled={!canManage}
              placeholder="helpdesk@instansi.go.id"
              {...register('support_email')}
            />
          </InputGroup>
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Telepon & WhatsApp Layanan"
          htmlFor="support_phone"
          description="Nomor telepon kantor dan kanal WhatsApp resmi."
          error={
            errors.support_phone?.message || errors.support_whatsapp?.message
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputGroup>
              <InputAddon>
                <Phone className="size-4 text-muted-foreground" />
              </InputAddon>
              <Input
                id="support_phone"
                disabled={!canManage}
                placeholder="(021) 555-0199"
                {...register('support_phone')}
              />
            </InputGroup>
            <InputGroup>
              <InputAddon>
                <MessageSquare className="size-4 text-muted-foreground" />
              </InputAddon>
              <Input
                id="support_whatsapp"
                disabled={!canManage}
                placeholder="+62 811-0000-199"
                {...register('support_whatsapp')}
              />
            </InputGroup>
          </div>
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Jam Operasional Layanan"
          htmlFor="support_hours"
          description="Jadwal layanan aktif tim TI / helpdesk."
          error={errors.support_hours?.message}
        >
          <Input
            id="support_hours"
            disabled={!canManage}
            placeholder="Senin – Jumat, 08:00 – 16:00 WIB"
            {...register('support_hours')}
          />
        </SettingsRow>
      </SettingsSectionCard>

      {/* Card 3: Footer & Tautan Bantuan */}
      <SettingsSectionCard title="Footer & Tautan Bantuan">
        <SettingsRow
          label="Pemilik Hak Cipta"
          htmlFor="footer_copyright_owner"
          description="Tampil pada baris copyright di bagian bawah halaman."
          required
          error={errors.footer_copyright_owner?.message}
        >
          <Input
            id="footer_copyright_owner"
            disabled={!canManage}
            placeholder="Pemerintah Daerah"
            {...register('footer_copyright_owner')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Tautan Pemilik Hak Cipta"
          htmlFor="footer_copyright_url"
          description="URL tujuan saat nama pemilik hak cipta diklik."
          error={errors.footer_copyright_url?.message}
        >
          <Input
            id="footer_copyright_url"
            type="url"
            disabled={!canManage}
            placeholder="https://instansi.go.id"
            {...register('footer_copyright_url')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Catatan Tambahan Footer"
          htmlFor="footer_note"
          description="Keterangan tambahan opsional (cth: dikelola oleh Bidang TIK)."
          error={errors.footer_note?.message}
        >
          <Input
            id="footer_note"
            disabled={!canManage}
            placeholder="Dikelola oleh Tim Transformasi Digital & TIK"
            {...register('footer_note')}
          />
        </SettingsRow>

        <Separator />

        <SettingsRow
          label="Tautan Footer"
          description="Maksimal 8 tautan cepat di sudut kanan footer aplikasi."
          align="start"
          error={errors.footer_links?.message}
        >
          <div className="space-y-2.5">
            {fields.map((item, index) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row items-start sm:items-center gap-2"
              >
                <div className="w-full sm:w-44 shrink-0">
                  <Input
                    disabled={!canManage}
                    placeholder="Label (cth: Panduan)"
                    {...register(`footer_links.${index}.label`)}
                  />
                  {errors.footer_links?.[index]?.label?.message && (
                    <p className="text-xs text-destructive mt-1">
                      {errors.footer_links[index].label.message}
                    </p>
                  )}
                </div>

                <div className="w-full flex-1 min-w-0">
                  <Input
                    disabled={!canManage}
                    placeholder="https://... atau /blueprint/..."
                    {...register(`footer_links.${index}.href`)}
                  />
                  {errors.footer_links?.[index]?.href?.message && (
                    <p className="text-xs text-destructive mt-1">
                      {errors.footer_links[index].href.message}
                    </p>
                  )}
                </div>

                <Can permission="settings.app.manage">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    mode="icon"
                    aria-label="Hapus tautan"
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="size-4 text-muted-foreground" />
                  </Button>
                </Can>
              </div>
            ))}

            <Can permission="settings.app.manage">
              {fields.length < 8 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => append({ label: '', href: '' })}
                >
                  <Plus className="size-3.5" />
                  Tambah Tautan Footer
                </Button>
              )}
            </Can>
          </div>
        </SettingsRow>
      </SettingsSectionCard>
    </div>
  );
}
