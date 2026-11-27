import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/**
 * Reusable accessible form field wrapper aligned strictly with `DESIGN.md`
 * and canonical Metronic `ProductFormSheet` / `CategoryFormSheet` patterns:
 * - `gap-2` vertical rhythm
 * - `Label className="text-xs"` (`12px font-medium`)
 * - `text-xs` helper & validation error text
 */
export function FormField({
  label,
  htmlFor,
  required = false,
  description,
  error,
  children,
  className,
}) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && (
        <Label htmlFor={htmlFor} className="text-xs">
          {label}
          {required && <span className="text-destructive ms-0.5">*</span>}
        </Label>
      )}
      {children}
      {description && !error && (
        <p className="text-xs font-normal text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p className="text-xs font-normal text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
