import { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { Input, InputWrapper } from '@/components/ui/input';

function formatThousandsId(num) {
  if (num === null || num === undefined || num === '' || Number.isNaN(Number(num))) {
    return '';
  }
  const n = Number(num);
  const sign = n < 0 ? '-' : '';
  const absStr = Math.trunc(Math.abs(n)).toString();
  return sign + absStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Indonesian Rupiah currency input.
 * Displays thousand separators (`1.500.000`) while emitting a clean numeric value
 * (compatible with `react-hook-form` Controller & Zod `z.number()`).
 */
export const CurrencyInput = forwardRef(function CurrencyInput(
  {
    value,
    onChange,
    onBlur,
    prefix = 'Rp',
    placeholder = '0',
    allowNegative = false,
    disabled = false,
    className,
    id,
    name,
    'aria-invalid': ariaInvalid,
  },
  ref,
) {
  const displayValue = formatThousandsId(value);

  const handleChange = (e) => {
    const raw = e.target.value;
    const isNeg = allowNegative && raw.trim().startsWith('-');
    const digits = raw.replace(/\D/g, '');
    if (!digits) {
      onChange?.(0);
      return;
    }
    const numeric = Number(digits) * (isNeg ? -1 : 1);
    onChange?.(numeric);
  };

  return (
    <InputWrapper className={cn(className)} aria-invalid={ariaInvalid}>
      {prefix && (
        <span className="text-xs font-medium text-muted-foreground select-none">
          {prefix}
        </span>
      )}
      <Input
        ref={ref}
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        value={displayValue}
        onChange={handleChange}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={ariaInvalid}
        className="tabular-nums text-end"
      />
    </InputWrapper>
  );
});
