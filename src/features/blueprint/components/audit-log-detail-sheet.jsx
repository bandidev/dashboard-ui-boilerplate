import { Badge, BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDateTime, formatNip } from '@/lib/format';

function formatJsonValue(value) {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Ya (true)' : 'Tidak (false)';
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  return JSON.stringify(value, null, 2);
}

/**
 * Authentic Metronic slide-over sheet aligned strictly with `DESIGN.md`
 * and `CustomerDetailsSheet` / `OrderDetailsSheet` hero & card structure.
 */
export function AuditLogDetailSheet({ open, onOpenChange, log, actionMeta }) {
  const oldValues =
    log?.old_values && typeof log.old_values === 'object' ? log.old_values : {};
  const newValues =
    log?.new_values && typeof log.new_values === 'object' ? log.new_values : {};

  const diffKeys = Array.from(
    new Set([...Object.keys(oldValues), ...Object.keys(newValues)]),
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 w-[min(720px,calc(100vw-2.5rem))] sm:max-w-none inset-5 border start-auto h-auto rounded-lg p-0 [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="border-b py-3.5 px-5 border-border">
          <SheetTitle className="font-medium">
            Detail Jejak Audit #{log?.id || '-'}
          </SheetTitle>
        </SheetHeader>

        <SheetBody className="p-0 grow">
          {log && (
            <>
              {/* Hero Strip (exact CustomerDetailsSheet pattern) */}
              <div className="flex justify-between items-center flex-wrap gap-3 border-b border-border px-5 py-4">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="lg:text-[22px] font-semibold text-foreground leading-none">
                      {log.auditable_type
                        ? `${log.auditable_type} #${log.auditable_id}`
                        : 'Event Sistem'}
                    </span>
                    <Badge
                      size="sm"
                      variant={actionMeta?.variant || 'secondary'}
                      appearance="light"
                    >
                      {log.action}
                    </Badge>
                  </div>
                  <div className="flex items-center flex-wrap gap-2 text-2sm">
                    <span className="font-normal text-muted-foreground">
                      Waktu:
                    </span>
                    <span className="font-medium text-foreground tabular-nums">
                      {formatDateTime(log.created_at)}
                    </span>
                    <BadgeDot className="bg-muted-foreground size-1" />
                    <span className="font-normal text-muted-foreground">
                      IP:
                    </span>
                    <span className="font-medium text-foreground tabular-nums">
                      {log.ip_address || '-'}
                    </span>
                    {log.fiscal_year && (
                      <>
                        <BadgeDot className="bg-muted-foreground size-1" />
                        <span className="font-medium text-foreground">
                          TA {log.fiscal_year}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <ScrollArea className="h-[calc(100dvh-16.2rem)] mx-1.5">
                <div className="px-3.5 py-5 space-y-5">
                  {/* Actor & Context Card */}
                  <Card className="rounded-md">
                    <CardHeader className="min-h-[38px] bg-accent/50">
                      <CardTitle className="text-2sm">
                        Aktor & Konteks Permintaan
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      <div className="grid sm:grid-cols-2 gap-4 text-2sm">
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-muted-foreground">
                            Pengguna
                          </span>
                          <span className="font-medium text-foreground">
                            {log.user?.name || 'Sistem'}
                          </span>
                          {log.user?.email && (
                            <span className="text-xs text-muted-foreground">
                              {log.user.email}
                            </span>
                          )}
                          {log.user?.nip && (
                            <span className="text-xs text-secondary-foreground tabular-nums">
                              NIP {formatNip(log.user.nip)}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-muted-foreground">
                            Aktivitas & Objek
                          </span>
                          <div className="flex items-center gap-1.5">
                            {actionMeta?.icon}
                            <span className="font-medium text-foreground">
                              {log.action}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {log.auditable_type
                              ? `${log.auditable_type} #${log.auditable_id}`
                              : 'Tidak terkait entitas'}
                          </span>
                        </div>
                      </div>

                      {log.user_agent && (
                        <div className="pt-3 border-t border-border/70">
                          <span className="text-xs text-muted-foreground block mb-1">
                            User Agent
                          </span>
                          <p className="text-xs text-secondary-foreground break-all">
                            {log.user_agent}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Before vs After JSONB Diff Table */}
                  <Card className="rounded-md">
                    <CardHeader className="min-h-[38px] bg-accent/50">
                      <CardTitle className="text-2sm">
                        Perbandingan Perubahan (PostgreSQL jsonb)
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      {diffKeys.length === 0 ? (
                        <p className="p-4 text-2sm text-muted-foreground">
                          Aktivitas ini tidak mencatat perubahan atribut payload
                          (event otentikasi atau operasi tanpa diff).
                        </p>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-accent/60">
                              <TableHead className="w-[140px] ps-4 text-secondary-foreground font-normal h-10">
                                Atribut
                              </TableHead>
                              <TableHead className="text-secondary-foreground font-normal h-10">
                                Nilai Lama (old_values)
                              </TableHead>
                              <TableHead className="pe-4 text-secondary-foreground font-normal h-10">
                                Nilai Baru (new_values)
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {diffKeys.map((key) => {
                              const beforeStr = formatJsonValue(oldValues[key]);
                              const afterStr = formatJsonValue(newValues[key]);
                              const changed = beforeStr !== afterStr;

                              return (
                                <TableRow
                                  key={key}
                                  className={changed ? 'bg-amber-500/5' : ''}
                                >
                                  <TableCell className="ps-4 align-top font-mono text-xs text-foreground">
                                    {key}
                                  </TableCell>
                                  <TableCell className="align-top">
                                    <pre className="text-xs text-muted-foreground whitespace-pre-wrap break-words font-mono m-0">
                                      {beforeStr}
                                    </pre>
                                  </TableCell>
                                  <TableCell className="pe-4 align-top">
                                    <pre className="text-xs text-foreground whitespace-pre-wrap break-words font-mono m-0">
                                      {afterStr}
                                    </pre>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </ScrollArea>
            </>
          )}
        </SheetBody>

        <SheetFooter className="flex-row border-t items-center justify-end p-5 border-border">
          <Button variant="outline" onClick={() => onOpenChange?.(false)}>
            Tutup
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
