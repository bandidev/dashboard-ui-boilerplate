import { Link } from 'react-router-dom';
import { toAbsoluteUrl } from '@/lib/helpers';
import { DEFAULT_APPS } from '@/mocks';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';

export function AppsDropdownMenu({
  trigger,
  apps = DEFAULT_APPS,
  footerPath = '#',
  footerLabel = 'Go to Apps',
  onToggleApp,
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-[325px] p-0" side="bottom" align="end">
        <div className="flex items-center justify-between gap-2.5 text-xs text-secondary-foreground font-medium px-5 py-3 border-b border-b-border">
          <span>Apps</span>
          <span>Enabled</span>
        </div>
        <div className="flex flex-col overflow-y-auto max-h-[400px] divide-y divide-border">
          {apps.map((item, index) => (
            <div
              key={item.id || index}
              className="flex items-center justify-between flex-wrap gap-2 px-5 py-3.5"
            >
              <div className="flex items-center flex-wrap gap-2">
                <div className="flex items-center justify-center shrink-0 rounded-full bg-accent/60 border border-border size-10">
                  <img
                    src={toAbsoluteUrl(`/media/brand-logos/${item.logo}`)}
                    className="size-6"
                    alt={item.title}
                  />
                </div>

                <div className="flex flex-col">
                  <a
                    href={item.href || '#'}
                    onClick={(e) => {
                      if (!item.href) e.preventDefault();
                    }}
                    className="text-sm font-semibold text-mono hover:text-primary"
                  >
                    {item.title}
                  </a>
                  <span className="text-xs font-medium text-secondary-foreground">
                    {item.description}
                  </span>
                </div>
              </div>
              <Switch
                defaultChecked={item.enabled}
                onCheckedChange={(checked) => onToggleApp?.(item, checked)}
                size="sm"
              />
            </div>
          ))}
        </div>
        <div className="grid p-5 border-t border-t-border">
          <Button asChild variant="outline" size="sm">
            <Link to={footerPath}>{footerLabel}</Link>
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
