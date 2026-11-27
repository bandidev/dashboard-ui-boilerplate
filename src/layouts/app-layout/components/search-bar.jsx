import { useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export function SearchBar({
  placeholder = 'Search...',
  shortcut = '⌘ K',
  value,
  onChange,
  onSearch,
}) {
  const isMobile = useIsMobile();
  const searchRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const inputProps = {
    ref: searchRef,
    type: 'text',
    className: 'px-7',
    placeholder,
    ...(value !== undefined ? { value } : {}),
    ...(onChange ? { onChange } : {}),
    ...(onSearch
      ? {
          onKeyDown: (e) => {
            if (e.key === 'Enter') onSearch(e.currentTarget.value);
          },
        }
      : {}),
  };

  if (isMobile) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            shape="circle"
            aria-label={placeholder}
            className="size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
          >
            <Search className="size-4.5!" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-56 p-4" align="center">
          <div className="relative">
            <Search className="size-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-2" />
            <Input {...inputProps} />
            {shortcut && (
              <Badge
                className="absolute top-1/2 -translate-y-1/2 end-2 gap-1"
                variant="outline"
                size="sm"
              >
                {shortcut}
              </Badge>
            )}
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div className="relative lg:w-[280px]">
      <Search className="size-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-2" />
      <Input {...inputProps} />
      {shortcut && (
        <Badge
          className="absolute top-1/2 -translate-y-1/2 end-2 gap-1"
          variant="outline"
          size="sm"
        >
          {shortcut}
        </Badge>
      )}
    </div>
  );
}
