import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  CircleCheck,
  LoaderCircleIcon,
  Pencil,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Can, FormField } from '@/components/common';
import { Badge, BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Stepper,
  StepperItem,
  StepperNav,
  StepperTitle,
  StepperTrigger,
} from '@/components/ui/stepper';
import { Textarea } from '@/components/ui/textarea';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNip,
} from '@/lib/format';
import {
  useDocumentDetailQuery,
  useTransitionDocumentMutation,
} from '../hooks/use-documents';
import { MODULE_OPTIONS, STATUS_OPTIONS } from '../schemas/document.schema';

const WORKFLOW_STEPS = [
  { key: 'draft', title: 'Draft' },
  { key: 'submitted', title: 'Diajukan' },
  { key: 'verified', title: 'Terverifikasi' },
  { key: 'approved', title: 'Disetujui' },
];

const HISTORY_LABELS = {
  created: 'Dokumen Dibuat',
  updated: 'Dokumen Diperbarui',
  submitted: 'Diajukan ke Verifikator',
  verified: 'Diverifikasi',
  approved: 'Disetujui Final',
  rejected: 'Ditolak / Dikembalikan',
};

function getStepIndex(status) {
  if (status === 'approved') return 4;
  if (status === 'verified') return 3;
  if (status === 'submitted') return 2;
  return 1;
}

/**
 * Authentic Metronic 2-column Split Detail & Workflow Sheet modeled directly after
 * `store-inventory/pages/components/order-details-sheet.jsx` & `track-shipping-sheet.jsx`.
 */
export function DocumentDetailSheet({
  open,
  onOpenChange,
  documentId,
  onEdit,
  onDelete,
}) {
  const [workflowNote, setWorkflowNote] = useState('');
  const [rejectError, setRejectError] = useState('');

  const { data: doc, isLoading } = useDocumentDetailQuery(documentId, open);
  const transitionMutation = useTransitionDocumentMutation();

  const statusMeta = STATUS_OPTIONS.find((s) => s.value === doc?.status);
  const moduleMeta = MODULE_OPTIONS.find((m) => m.value === doc?.module);
  const currentStep = getStepIndex(doc?.status);
  const isRejected = doc?.status === 'rejected';

  const handleTransition = async (action) => {
    setRejectError('');
    if (action === 'reject' && !workflowNote.trim()) {
      setRejectError('Alasan penolakan wajib diisi.');
      return;
    }
    await transitionMutation.mutateAsync({
      id: doc.id,
      action,
      note: workflowNote.trim() || undefined,
    });
    setWorkflowNote('');
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 w-[min(1080px,calc(100vw-2.5rem))] sm:max-w-none inset-5 border start-auto h-auto rounded-lg p-0 [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="border-b py-3.5 px-5 border-border">
          <SheetTitle className="font-medium">
            Detail & Alur Persetujuan Dokumen
          </SheetTitle>
        </SheetHeader>

        <SheetBody className="p-0 grow">
          {isLoading || !doc ? (
            <div className="flex items-center justify-center h-[420px] gap-2 text-sm text-muted-foreground">
              <LoaderCircleIcon className="size-4 animate-spin" />
              Memuat detail dokumen dari PostgreSQL...
            </div>
          ) : (
            <>
              {/* Hero Strip (exact OrderDetailsSheet pattern) */}
              <div className="flex justify-between flex-wrap gap-3 border-b border-border px-5 py-4">
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="lg:text-[22px] font-semibold text-foreground leading-none tabular-nums">
                      {doc.code}
                    </span>
                    {statusMeta && (
                      <Badge
                        size="sm"
                        variant={statusMeta.variant}
                        appearance="light"
                      >
                        {statusMeta.label}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center flex-wrap gap-1.5 text-2sm">
                    <span className="font-normal text-muted-foreground">
                      Tanggal
                    </span>
                    <span className="font-medium text-foreground/80">
                      {formatDate(doc.document_date, { style: 'long' })}
                    </span>
                    <BadgeDot className="bg-muted-foreground/60 size-1 mx-1" />
                    <span className="font-normal text-muted-foreground">
                      Unit Kerja:
                    </span>
                    <span className="font-medium text-foreground/80">
                      {doc.org_unit?.name || '-'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {doc.status !== 'approved' && (
                    <Can permission="documents.delete">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          onOpenChange(false);
                          onDelete?.(doc);
                        }}
                      >
                        Hapus
                      </Button>
                    </Can>
                  )}
                  {['draft', 'rejected'].includes(doc.status) && (
                    <Can permission="documents.update">
                      <Button
                        variant="outline"
                        onClick={() => {
                          onOpenChange(false);
                          onEdit?.(doc);
                        }}
                      >
                        <Pencil className="size-3.5" />
                        Ubah
                      </Button>
                    </Can>
                  )}
                  <Button variant="mono" onClick={() => window.print()}>
                    Cetak Ringkasan
                  </Button>
                </div>
              </div>

              <ScrollArea
                className="flex flex-col h-[calc(100dvh-15.8rem)] mx-1.5"
                viewportClassName="[&>div]:h-full [&>div>div]:h-full"
              >
                <div className="flex flex-wrap md:flex-nowrap px-3.5 grow">
                  {/* Left Main Column */}
                  <div className="grow md:border-e border-border md:pe-5 space-y-5 py-5 min-w-0">
                    {/* Approval Stepper Card (exact TrackShippingSheet / OrderDetailsSheet pattern) */}
                    <Card className="rounded-md">
                      <CardContent className="p-0">
                        <div className="flex items-start flex-wrap gap-3 justify-between bg-accent/50 px-5 py-4 border-b border-border">
                          <div className="flex flex-col gap-1">
                            <span className="text-sm font-semibold text-foreground">
                              {doc.title}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {moduleMeta?.label || doc.module} • Tahun Anggaran{' '}
                              {doc.fiscal_year}
                            </span>
                          </div>
                          <Badge variant="outline" size="sm">
                            {doc.org_unit?.code || '-'}
                          </Badge>
                        </div>

                        <Stepper
                          value={currentStep}
                          className="w-full p-5 pt-3"
                        >
                          <StepperNav className="flex w-full flex-wrap gap-2">
                            {WORKFLOW_STEPS.map((step, index) => {
                              const stepNum = index + 1;
                              const isCompleted =
                                !isRejected && stepNum <= currentStep;

                              return (
                                <StepperItem
                                  key={step.key}
                                  step={stepNum}
                                  className="relative flex-1 flex items-center"
                                >
                                  <StepperTrigger className="flex flex-col items-center w-full cursor-default">
                                    <div className="h-1.5 w-full mt-2 rounded-full bg-border relative overflow-hidden">
                                      {isRejected && stepNum === 1 ? (
                                        <div className="h-full w-full bg-destructive absolute top-0 left-0 rounded-full" />
                                      ) : isCompleted ? (
                                        <div className="h-full w-full bg-green-500 absolute top-0 left-0 rounded-full" />
                                      ) : null}
                                    </div>
                                    <div className="flex items-center gap-1.5 w-full mt-2 -ms-0.5">
                                      {isRejected && stepNum === 1 ? (
                                        <XCircle
                                          className="text-destructive shrink-0"
                                          size={17}
                                        />
                                      ) : isCompleted ? (
                                        <CircleCheck
                                          className="fill-green-500 text-background shrink-0"
                                          size={18}
                                        />
                                      ) : (
                                        <Circle
                                          className="text-muted-foreground shrink-0"
                                          size={17}
                                        />
                                      )}
                                      <StepperTitle className="font-medium text-2sm text-secondary-foreground">
                                        {step.title}
                                      </StepperTitle>
                                    </div>
                                  </StepperTrigger>
                                </StepperItem>
                              );
                            })}
                          </StepperNav>
                        </Stepper>
                      </CardContent>
                    </Card>

                    {/* Document Metadata Card (exact Order Data card pattern) */}
                    <Card className="rounded-md">
                      <CardHeader className="min-h-[38px] bg-accent/50">
                        <CardTitle className="text-2sm">Data Dokumen</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid sm:grid-cols-4 gap-5">
                          {[
                            {
                              label: 'Modul',
                              value: moduleMeta?.label || doc.module,
                            },
                            {
                              label: 'Tahun Anggaran',
                              value: `TA ${doc.fiscal_year}`,
                            },
                            {
                              label: 'Nominal',
                              value: formatCurrency(doc.amount),
                            },
                            {
                              label: 'Lampiran',
                              value: doc.attachment_name || 'Tidak ada',
                            },
                          ].map((item) => (
                            <div
                              key={item.label}
                              className="flex flex-col gap-1.5"
                            >
                              <span className="text-2sm font-normal text-muted-foreground">
                                {item.label}
                              </span>
                              <span className="text-2sm font-medium text-foreground tabular-nums break-words">
                                {item.value}
                              </span>
                            </div>
                          ))}
                        </div>

                        {doc.notes && (
                          <>
                            <Separator />
                            <div className="flex flex-col gap-1">
                              <span className="text-2sm text-muted-foreground">
                                Catatan / Uraian
                              </span>
                              <p className="text-2sm text-foreground leading-relaxed">
                                {doc.notes}
                              </p>
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>

                    {/* Activity Log Card (exact TrackShippingSheet Shipping Log pattern) */}
                    <Card className="rounded-md">
                      <CardHeader className="min-h-[38px] bg-accent/50">
                        <CardTitle className="text-2sm">
                          Riwayat Aktivitas & Persetujuan
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {(doc.histories || []).length === 0 ? (
                          <p className="text-2sm text-muted-foreground">
                            Belum ada riwayat aktivitas.
                          </p>
                        ) : (
                          doc.histories.map((item, index) => (
                            <div
                              key={item.id || index}
                              className="flex items-start gap-2.5 relative mb-4 last:mb-0"
                            >
                              <div className="flex flex-col items-center gap-2 h-full mt-1">
                                <BadgeDot className="bg-secondary-foreground size-1.5 shrink-0 z-1" />
                                {index < doc.histories.length - 1 && (
                                  <Separator
                                    className="h-full absolute w-0.5 bg-muted-foreground/30 rounded-full top-3.5"
                                    orientation="vertical"
                                  />
                                )}
                              </div>
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center flex-wrap gap-2">
                                  <span className="text-2sm font-medium text-foreground">
                                    {HISTORY_LABELS[item.action] || item.action}
                                  </span>
                                  <span className="text-xs text-muted-foreground tabular-nums">
                                    {formatDateTime(item.createdAt)}
                                  </span>
                                </div>
                                {item.note && (
                                  <span className="text-xs text-muted-foreground">
                                    {item.note}
                                  </span>
                                )}
                                <span className="text-2xs text-muted-foreground">
                                  Oleh {item.actorName}
                                  {item.actorRole ? ` (${item.actorRole})` : ''}
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Right Sidebar Column (exact OrderDetailsSheet Summary pattern) */}
                  <div className="w-full shrink-0 md:w-[320px] lg:w-[340px] py-5 md:ps-5 space-y-5">
                    {doc.status !== 'approved' && (
                      <Card className="rounded-md">
                        <CardHeader className="min-h-[38px] bg-accent/50">
                          <CardTitle className="text-2sm">
                            Tindakan Persetujuan
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3.5">
                          <FormField
                            label="Catatan Disposisi"
                            error={rejectError}
                          >
                            <Textarea
                              rows={3}
                              value={workflowNote}
                              onChange={(e) => {
                                setWorkflowNote(e.target.value);
                                if (rejectError) setRejectError('');
                              }}
                              placeholder="Tulis catatan verifikasi atau alasan penolakan..."
                            />
                          </FormField>

                          <div className="flex flex-col gap-2">
                            {['draft', 'rejected'].includes(doc.status) && (
                              <Can permission="documents.submit">
                                <Button
                                  className="w-full"
                                  disabled={transitionMutation.isPending}
                                  onClick={() => handleTransition('submit')}
                                >
                                  <Send className="size-3.5" />
                                  Ajukan Verifikasi
                                </Button>
                              </Can>
                            )}

                            {doc.status === 'submitted' && (
                              <Can permission="documents.verify">
                                <Button
                                  className="w-full"
                                  disabled={transitionMutation.isPending}
                                  onClick={() => handleTransition('verify')}
                                >
                                  <ShieldCheck className="size-3.5" />
                                  Verifikasi Berkas
                                </Button>
                              </Can>
                            )}

                            {doc.status === 'verified' && (
                              <Can permission="documents.approve">
                                <Button
                                  className="w-full"
                                  variant="mono"
                                  disabled={transitionMutation.isPending}
                                  onClick={() => handleTransition('approve')}
                                >
                                  <CheckCircle2 className="size-3.5" />
                                  Setujui Final
                                </Button>
                              </Can>
                            )}

                            {['submitted', 'verified'].includes(doc.status) && (
                              <Can permission="documents.reject">
                                <Button
                                  className="w-full"
                                  variant="outline"
                                  disabled={transitionMutation.isPending}
                                  onClick={() => handleTransition('reject')}
                                >
                                  <XCircle className="size-3.5 text-destructive" />
                                  Tolak / Kembalikan
                                </Button>
                              </Can>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    <Card className="rounded-md">
                      <CardHeader className="min-h-[38px] bg-accent/50">
                        <CardTitle className="text-2sm">
                          Ringkasan & Pembuat
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-col gap-1.5">
                          <span className="text-sm font-medium text-foreground">
                            {doc.creator?.name || '-'}
                          </span>
                          {doc.creator?.nip && (
                            <span className="text-2sm text-secondary-foreground tabular-nums">
                              NIP {formatNip(doc.creator.nip)}
                            </span>
                          )}
                          <span className="text-2sm text-secondary-foreground">
                            {doc.org_unit?.name || '-'}
                          </span>
                        </div>

                        <Separator className="my-4" />

                        <div className="flex items-center justify-between">
                          <span className="text-sm text-secondary-foreground">
                            Nilai Anggaran
                          </span>
                          <span className="text-sm font-semibold text-foreground tabular-nums">
                            {formatCurrency(doc.amount)}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </ScrollArea>
            </>
          )}
        </SheetBody>

        <SheetFooter className="flex-row border-t items-center justify-end p-5 border-border">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
