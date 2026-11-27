import {
  CheckCircle2,
  Clock,
  FileEdit,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

const ACTION_META = {
  created: { icon: FileEdit, color: 'text-muted-foreground bg-muted', badge: 'secondary', label: 'Dibuat' },
  updated: { icon: FileEdit, color: 'text-info bg-info/10', badge: 'info', label: 'Diperbarui' },
  submitted: { icon: Send, color: 'text-primary bg-primary/10', badge: 'primary', label: 'Diajukan' },
  verified: { icon: ShieldCheck, color: 'text-info bg-info/10', badge: 'info', label: 'Diverifikasi' },
  approved: { icon: CheckCircle2, color: 'text-success bg-success/10', badge: 'success', label: 'Disetujui' },
  rejected: { icon: XCircle, color: 'text-destructive bg-destructive/10', badge: 'destructive', label: 'Ditolak' },
};

/**
 * Reusable Approval & Audit Trail Timeline for government/enterprise workflows
 * (Cuti/Mutasi SIMPEG, Usulan RKPD/RKA, SPP/SPM/SP2D, Notulen/SPPD).
 *
 * `items`: `[{ id, action, actorName, actorRole, note, createdAt, toStatus }]`
 */
export function ApprovalTimeline({ items = [], emptyText = 'Belum ada riwayat aktivitas.', className }) {
  if (!items.length) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-dashed border-border p-4 text-xs text-muted-foreground">
        <Clock className="size-4" />
        {emptyText}
      </div>
    );
  }

  return (
    <ol className={cn('relative space-y-4 ps-6', className)}>
      <span
        aria-hidden="true"
        className="absolute top-2 bottom-2 start-2.5 w-px bg-border"
      />
      {items.map((item, idx) => {
        const meta = ACTION_META[item.action] || ACTION_META.updated;
        const Icon = meta.icon;
        return (
          <li key={item.id || idx} className="relative">
            <span
              className={cn(
                'absolute -start-6 top-0.5 flex size-5 items-center justify-center rounded-full ring-4 ring-background',
                meta.color,
              )}
            >
              <Icon className="size-3" />
            </span>

            <div className="flex flex-col gap-1 rounded-md border border-border/70 bg-card p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant={meta.badge} appearance="light" size="sm">
                    {item.actionLabel || meta.label}
                  </Badge>
                  <span className="text-xs font-medium text-foreground">
                    {item.actorName || item.actor?.name || 'Sistem'}
                  </span>
                  {item.actorRole && (
                    <span className="text-2xs text-muted-foreground">
                      ({item.actorRole})
                    </span>
                  )}
                </div>
                <time className="text-2xs text-muted-foreground tabular-nums">
                  {formatDateTime(item.createdAt || item.created_at)}
                </time>
              </div>
              {item.note && (
                <p className="text-xs text-secondary-foreground leading-relaxed mt-0.5">
                  {item.note}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
