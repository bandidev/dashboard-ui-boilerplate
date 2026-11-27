import { cn } from '@/lib/utils';
import { Badge, BadgeDot } from '@/components/ui/badge';

const STATUS_VARIANT_MAP = {
  success: 'success',
  active: 'success',
  approved: 'success',
  delivered: 'success',
  primary: 'primary',
  submitted: 'primary',
  warning: 'warning',
  pending: 'warning',
  error: 'destructive',
  destructive: 'destructive',
  rejected: 'destructive',
  cancelled: 'destructive',
  info: 'info',
  verified: 'info',
  draft: 'secondary',
  neutral: 'secondary',
  secondary: 'secondary',
  default: 'secondary',
};

/**
 * Standardized semantic status badge across features (including enterprise approval statuses).
 */
export function StatusBadge({
  status = 'neutral',
  variant: variantProp,
  label,
  dot = false,
  appearance = 'light',
  size = 'md',
  className,
  children,
}) {
  const variant =
    variantProp ||
    STATUS_VARIANT_MAP[String(status).toLowerCase()] ||
    'secondary';

  return (
    <Badge
      variant={variant}
      appearance={appearance}
      size={size}
      className={cn(className)}
    >
      {dot && <BadgeDot />}
      {children ?? label ?? status}
    </Badge>
  );
}
