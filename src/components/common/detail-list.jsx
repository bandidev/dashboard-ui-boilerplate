import { cn } from '@/lib/utils';

/**
 * Clean key-value detail grid for employee profiles, budget summaries, SPPD, and document details.
 * `items`: `[{ label: 'NIP', value: '19900115 201503 1 002', fullWidth?: boolean }]`
 */
export function DetailList({ items = [], columns = 2, className }) {
  const gridClass =
    columns === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : columns === 1
        ? 'grid-cols-1'
        : 'grid-cols-1 sm:grid-cols-2';

  return (
    <dl className={cn('grid gap-x-6 gap-y-4', gridClass, className)}>
      {items.map((item, idx) => (
        <div
          key={item.key || item.label || idx}
          className={cn(
            'flex flex-col gap-1 border-b border-border/60 pb-3',
            item.fullWidth && 'sm:col-span-full',
          )}
        >
          <dt className="text-xs font-normal text-muted-foreground">
            {item.label}
          </dt>
          <dd className="text-sm font-medium text-foreground break-words">
            {item.value ?? '-'}
          </dd>
        </div>
      ))}
    </dl>
  );
}
