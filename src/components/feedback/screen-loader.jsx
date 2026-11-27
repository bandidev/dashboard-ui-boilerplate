import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';

export function ScreenLoader({ className, label = 'Loading...' }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-2 justify-center fixed inset-0 z-50 bg-background/80 transition-opacity duration-700 ease-in-out',
        className,
      )}
    >
      <img
        className="h-[30px] max-w-none"
        src={toAbsoluteUrl('/media/app/mini-logo.svg')}
        alt="logo"
      />
      <div className="text-muted-foreground font-medium text-sm">{label}</div>
    </div>
  );
}
