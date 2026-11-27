import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/**
 * Canonical Metronic 9.5.0 outer gray-framed settings card copied verbatim from
 * `store-inventory/pages/components/settings/components/general-settings/basics.jsx`.
 */
export function SettingsSectionCard({ title, action, children, className }) {
  return (
    <Card className={cn('bg-accent/70 rounded-md shadow-none', className)}>
      <CardContent className="p-0 flex flex-col">
        <div className="flex items-center justify-between gap-2 pe-1.5">
          <h3 className="text-sm font-medium text-foreground py-2.5 ps-2.5">
            {title}
          </h3>
          {action}
        </div>
        <div className="bg-background rounded-md m-1 mt-0 border border-input p-5 space-y-5">
          {children}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Canonical horizontal 1/3 - 2/3 setting row copied verbatim from `basics.jsx`,
 * `preferences.jsx`, and `ai-features.jsx`.
 */
export function SettingsRow({
  label,
  htmlFor,
  description,
  required = false,
  error,
  align = 'center',
  children,
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-5',
        align === 'start' ? 'md:items-start' : 'md:items-center',
      )}
    >
      <div className="flex flex-col gap-0.5 md:col-span-4 min-w-0">
        <Label htmlFor={htmlFor} className="text-2sm font-medium">
          {label}
          {required && <span className="text-destructive ms-0.5">*</span>}
        </Label>
        {description && (
          <span className="text-xs font-normal text-muted-foreground leading-snug">
            {description}
          </span>
        )}
      </div>
      <div className="md:col-span-8 min-w-0 w-full">
        {children}
        {error && (
          <p className="text-xs text-destructive mt-1.5" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
