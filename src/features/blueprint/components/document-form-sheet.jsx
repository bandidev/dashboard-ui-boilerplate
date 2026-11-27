import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircleIcon } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  AsyncCombobox,
  CurrencyInput,
  DatePicker,
  FileUploadField,
  FormField,
} from '@/components/common';
import { Badge } from '@/components/ui/badge';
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
import { Textarea } from '@/components/ui/textarea';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { formatCurrency, formatDate } from '@/lib/format';
import { useWorkspace } from '@/providers/workspace-context';
import { applyServerErrorsToForm } from '@/services/api-client';
import {
  useCreateDocumentMutation,
  useUpdateDocumentMutation,
} from '../hooks/use-documents';
import { documentSchema, MODULE_OPTIONS } from '../schemas/document.schema';

const FORM_ID = 'metronic-blueprint-document-form';

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Authentic Metronic 2-column Split Form Sheet modeled directly after
 * `store-inventory/pages/components/product-form-sheet.jsx` (`lg:w-[1040px]`).
 */
export function DocumentFormSheet({ open, onOpenChange, document }) {
  const isEdit = Boolean(document?.id);
  const { fiscalYear, orgUnits, orgUnitId } = useWorkspace();
  const [attachments, setAttachments] = useState([]);

  const createMutation = useCreateDocumentMutation();
  const updateMutation = useUpdateDocumentMutation();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const unitOptions = orgUnits
    .filter((u) => u.id !== 'all')
    .map((u) => ({
      value: String(u.id),
      label: `${u.code} — ${u.name}`,
      description: u.shortName,
    }));

  const defaultOrgUnitId =
    document?.org_unit_id ||
    (orgUnitId !== 'all' ? Number(orgUnitId) : Number(unitOptions[0]?.value || 1));

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(documentSchema),
    defaultValues: {
      code: '',
      title: '',
      module: 'keuangan',
      fiscal_year: fiscalYear,
      org_unit_id: defaultOrgUnitId,
      amount: 0,
      document_date: '',
      notes: '',
    },
  });

  const watched = useWatch({ control });

  useUnsavedChanges(open && isDirty);

  useEffect(() => {
    if (!open) return;
    reset({
      code: document?.code || '',
      title: document?.title || '',
      module: document?.module || 'keuangan',
      fiscal_year: document?.fiscal_year || fiscalYear,
      org_unit_id: document?.org_unit_id || defaultOrgUnitId,
      amount: Number(document?.amount ?? 0),
      document_date: document?.document_date || getTodayIso(),
      notes: document?.notes || '',
    });
  }, [open, document, fiscalYear, defaultOrgUnitId, reset]);

  const activeAttachments =
    attachments.length > 0
      ? attachments
      : document?.attachment_name
        ? [{ name: document.attachment_name, size: 0 }]
        : [];

  const handleClose = (nextOpen) => {
    if (!nextOpen) setAttachments([]);
    onOpenChange?.(nextOpen);
  };

  const onSubmit = async (values) => {
    const payload = {
      ...values,
      attachment_name: activeAttachments[0]?.name || null,
    };

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: document.id, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      handleClose(false);
    } catch (error) {
      applyServerErrorsToForm(error, setError);
    }
  };

  const selectedUnit = orgUnits.find(
    (u) => String(u.id) === String(watched?.org_unit_id),
  );
  const selectedModule = MODULE_OPTIONS.find((m) => m.value === watched?.module);

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent className="gap-0 w-[min(1080px,calc(100vw-2.5rem))] sm:max-w-none inset-5 border start-auto h-auto rounded-lg p-0 [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="border-b py-3.5 px-5 border-border">
          <SheetTitle className="font-medium">
            {isEdit ? `Ubah Dokumen — ${document.code}` : 'Tambah Dokumen Baru'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody className="p-0 grow">
          {/* Sub-header toolbar (exact ProductFormSheet pattern) */}
          <div className="flex justify-between items-center gap-2 flex-wrap border-b border-border px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" appearance="light">
                {isEdit ? `Status: ${document.status}` : 'Draft Baru'}
              </Badge>
              <Badge variant="outline">TA {watched?.fiscal_year || fiscalYear}</Badge>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => handleClose(false)}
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
                {isEdit ? 'Simpan Perubahan' : 'Simpan Draft'}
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
              {/* Left Column: Primary Cards */}
              <div className="grow md:border-e border-border md:pe-5 space-y-5 py-5 min-w-0">
                <Card className="rounded-md">
                  <CardHeader className="min-h-[38px] bg-accent/50">
                    <CardTitle className="text-2sm">Informasi Dokumen</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        label="Kode / Nomor Dokumen"
                        htmlFor="doc-code"
                        required
                        error={errors.code?.message}
                      >
                        <Input
                          id="doc-code"
                          placeholder="cth: KEU/SPJ/2026/025"
                          aria-invalid={Boolean(errors.code)}
                          {...register('code')}
                        />
                      </FormField>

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
                              indicatorPosition="right"
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Pilih modul" />
                              </SelectTrigger>
                              <SelectContent>
                                {MODULE_OPTIONS.map((opt) => (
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
                      label="Judul Dokumen / Uraian Kegiatan"
                      htmlFor="doc-title"
                      required
                      error={errors.title?.message}
                    >
                      <Input
                        id="doc-title"
                        placeholder="cth: SPJ Belanja Operasional Triwulan II"
                        aria-invalid={Boolean(errors.title)}
                        {...register('title')}
                      />
                    </FormField>

                    <FormField
                      label="Catatan / Dasar Hukum"
                      htmlFor="doc-notes"
                      error={errors.notes?.message}
                    >
                      <Textarea
                        id="doc-notes"
                        className="min-h-[96px]"
                        placeholder="Ringkasan kelengkapan berkas, nomor DPA, atau keterangan disposisi..."
                        {...register('notes')}
                      />
                    </FormField>
                  </CardContent>
                </Card>

                <Card className="rounded-md">
                  <CardHeader className="min-h-[38px] bg-accent/50">
                    <CardTitle className="text-2sm">
                      Unit Kerja, Jadwal & Anggaran
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    <FormField
                      label="Perangkat Daerah / Unit Kerja (OPD)"
                      required
                      error={errors.org_unit_id?.message}
                    >
                      <Controller
                        control={control}
                        name="org_unit_id"
                        render={({ field }) => (
                          <AsyncCombobox
                            value={String(field.value || '')}
                            onChange={(val) => field.onChange(Number(val))}
                            options={unitOptions}
                            placeholder="Cari & pilih OPD..."
                            searchPlaceholder="Ketik kode atau nama OPD..."
                          />
                        )}
                      />
                    </FormField>

                    <div className="grid sm:grid-cols-3 gap-4">
                      <FormField
                        label="Tahun Anggaran"
                        htmlFor="doc-fy"
                        required
                        error={errors.fiscal_year?.message}
                      >
                        <Input
                          id="doc-fy"
                          type="number"
                          className="tabular-nums"
                          {...register('fiscal_year')}
                        />
                      </FormField>

                      <FormField
                        label="Tanggal Dokumen"
                        required
                        error={errors.document_date?.message}
                        className="sm:col-span-2"
                      >
                        <Controller
                          control={control}
                          name="document_date"
                          render={({ field }) => (
                            <DatePicker
                              value={field.value}
                              onChange={field.onChange}
                            />
                          )}
                        />
                      </FormField>
                    </div>

                    <FormField
                      label="Nilai Anggaran / Nominal (Rp)"
                      htmlFor="doc-amount"
                      description="Isi 0 untuk dokumen non-anggaran (SK Kepegawaian, Notulen, Agenda)."
                      error={errors.amount?.message}
                    >
                      <Controller
                        control={control}
                        name="amount"
                        render={({ field }) => (
                          <CurrencyInput
                            id="doc-amount"
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            aria-invalid={Boolean(errors.amount)}
                          />
                        )}
                      />
                    </FormField>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column: Attachment & Live Summary Card */}
              <div className="w-full shrink-0 md:w-[320px] lg:w-[340px] py-5 md:ps-5 space-y-5">
                <Card className="rounded-md">
                  <CardHeader className="min-h-[38px] bg-accent/50">
                    <CardTitle className="text-2sm">Lampiran Berkas</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <FileUploadField
                      value={activeAttachments}
                      onChange={setAttachments}
                      accept=".pdf,.xlsx,.docx,.jpg,.png"
                      maxSizeMb={5}
                    />
                  </CardContent>
                </Card>

                <Card className="rounded-md">
                  <CardHeader className="min-h-[38px] bg-accent/50">
                    <CardTitle className="text-2sm">Ringkasan</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { label: 'Kode', value: watched?.code || '-' },
                      { label: 'Modul', value: selectedModule?.label || '-' },
                      {
                        label: 'Unit Kerja',
                        value: selectedUnit?.shortName || selectedUnit?.name || '-',
                      },
                      {
                        label: 'Tanggal',
                        value: watched?.document_date
                          ? formatDate(watched.document_date)
                          : '-',
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="text-2sm text-secondary-foreground">
                          {row.label}
                        </span>
                        <span className="text-2sm font-medium text-foreground truncate max-w-[175px]">
                          {row.value}
                        </span>
                      </div>
                    ))}

                    <Separator className="my-3" />

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-foreground">
                        Nominal
                      </span>
                      <span className="text-sm font-semibold text-foreground tabular-nums">
                        {formatCurrency(watched?.amount || 0)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </form>
          </ScrollArea>
        </SheetBody>

        <SheetFooter className="flex-row border-t not-only-of-type:justify-between items-center p-5 border-border gap-2">
          <span className="text-xs text-muted-foreground">
            Validasi otomatis tersambung ke Laravel FormRequest (HTTP 422).
          </span>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => handleClose(false)}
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
              {isEdit ? 'Simpan Perubahan' : 'Simpan Draft'}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
