import { useState } from 'react';
import { CalendarIcon, X } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

function toDateObj(value) {
  if (!value) return undefined;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function toIsoDateString(date) {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Reusable single DatePicker (`YYYY-MM-DD` string or Date value).
 */
export function DatePicker({
  value,
  onChange,
  placeholder = 'Pilih tanggal',
  clearable = true,
  disabled = false,
  className,
  outputFormat = 'iso',
}) {
  const [open, setOpen] = useState(false);
  const selected = toDateObj(value);

  const handleSelect = (date) => {
    if (!date) {
      onChange?.(outputFormat === 'iso' ? '' : undefined);
    } else {
      onChange?.(outputFormat === 'iso' ? toIsoDateString(date) : date);
    }
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className={cn('relative w-full', className)}>
          <Button
            type="button"
            variant="outline"
            mode="input"
            disabled={disabled}
            placeholder={!selected}
            className="w-full justify-between font-normal pe-8"
          >
            <span className="truncate">
              {selected ? formatDate(selected, { style: 'long' }) : placeholder}
            </span>
            <CalendarIcon className="size-4 text-muted-foreground shrink-0" />
          </Button>
          {clearable && selected && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange?.(outputFormat === 'iso' ? '' : undefined);
              }}
              aria-label="Hapus tanggal"
              className="absolute top-1/2 end-7 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={handleSelect}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}

/**
 * Reusable DateRangePicker (`{ from, to }`).
 */
export function DateRangePicker({
  value,
  onChange,
  placeholder = 'Rentang tanggal',
  disabled = false,
  className,
}) {
  const [open, setOpen] = useState(false);
  const selected = {
    from: toDateObj(value?.from),
    to: toDateObj(value?.to),
  };

  const label = selected.from
    ? selected.to
      ? `${formatDate(selected.from)} – ${formatDate(selected.to)}`
      : formatDate(selected.from)
    : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            'justify-between gap-2 font-normal',
            !selected.from && 'text-muted-foreground',
            className,
          )}
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <CalendarIcon className="size-3.5 text-muted-foreground shrink-0" />
            <span className="truncate">{label}</span>
          </span>
          {selected.from && (
            <X
              className="size-3.5 text-muted-foreground hover:text-foreground shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                onChange?.({ from: '', to: '' });
              }}
            />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          numberOfMonths={2}
          selected={selected}
          onSelect={(range) =>
            onChange?.({
              from: range?.from ? toIsoDateString(range.from) : '',
              to: range?.to ? toIsoDateString(range.to) : '',
            })
          }
          autoFocus
        />
        <div className="flex items-center justify-between border-t border-border p-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange?.({ from: '', to: '' });
              setOpen(false);
            }}
          >
            Reset
          </Button>
          <Button type="button" size="sm" onClick={() => setOpen(false)}>
            Terapkan
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
