import { Fragment } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMenu } from '@/hooks/use-menu';
import { useLayout } from '../use-layout';

export function Breadcrumb({ items: customItems }) {
  const { pathname } = useLocation();
  const { navigation } = useLayout();
  const { getBreadcrumb, isActive } = useMenu(pathname);
  const items = customItems || getBreadcrumb(navigation);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-1.25 text-xs lg:text-sm font-medium mb-3.5 lg:mb-0 px-5 lg:px-0">
      {items.map((item, index) => {
        const last = index === items.length - 1;
        const active = item.path ? isActive(item.path) : false;

        return (
          <Fragment key={`root-${index}`}>
            <span
              className={cn(active ? 'text-mono' : 'text-muted-foreground')}
              key={`item-${index}`}
            >
              {item.title}
            </span>
            {!last && (
              <ChevronRight
                className="size-3.5 text-muted-foreground"
                key={`separator-${index}`}
              />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
