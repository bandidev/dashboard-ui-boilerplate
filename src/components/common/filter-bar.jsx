import { RotateCcw, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, InputWrapper } from '@/components/ui/input';

/**
 * Standardized enterprise FilterBar above tables & reports.
 */
export function FilterBar({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Cari data...',
  activeCount = 0,
  onReset,
  children,
  actions,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-2.5',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
        {onSearchChange && (
          <div className="w-full sm:w-[240px]">
            <InputWrapper>
              <Search className="size-4" />
              <Input
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
              />
              {searchValue !== '' && (
                <Button
                  type="button"
                  variant="dim"
                  className="-me-4"
                  onClick={() => onSearchChange('')}
                  aria-label="Hapus pencarian"
                >
                  <X className="size-4" />
                </Button>
              )}
            </InputWrapper>
          </div>
        )}

        {children}

        {onReset && activeCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            Reset
            <Badge variant="secondary" size="sm">
              {activeCount}
            </Badge>
          </Button>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}
