import { Link } from 'react-router-dom';
import { ChevronFirst } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useLayout } from '../use-layout';

export function SidebarHeader() {
  const { sidebarCollapse, setSidebarCollapse, config } = useLayout();
  const logo = config.logo || {};

  const handleToggleClick = () => {
    setSidebarCollapse((prev) => !prev);
  };

  return (
    <div className="sidebar-header hidden lg:flex items-center relative justify-between px-3 lg:px-6 shrink-0">
      <Link to={config.homePath || '/'}>
        <div className="dark:hidden">
          <img
            src={toAbsoluteUrl(logo.light || '/media/app/default-logo.svg')}
            className="default-logo h-[22px] max-w-none"
            alt={logo.alt || 'Default Logo'}
          />
          <img
            src={toAbsoluteUrl(logo.mini || '/media/app/mini-logo.svg')}
            className="small-logo h-[22px] max-w-none"
            alt="Mini Logo"
          />
        </div>
        <div className="hidden dark:block">
          <img
            src={toAbsoluteUrl(logo.dark || '/media/app/default-logo-dark.svg')}
            className="default-logo h-[22px] max-w-none"
            alt="Default Dark Logo"
          />
          <img
            src={toAbsoluteUrl(logo.mini || '/media/app/mini-logo.svg')}
            className="small-logo h-[22px] max-w-none"
            alt="Mini Logo"
          />
        </div>
      </Link>
      <Button
        data-sidebar-toggle=""
        onClick={handleToggleClick}
        size="sm"
        mode="icon"
        variant="outline"
        aria-label={sidebarCollapse ? 'Expand sidebar' : 'Collapse sidebar'}
        className={cn(
          'size-7 absolute start-full top-2/4 rtl:translate-x-2/4 -translate-x-2/4 -translate-y-2/4 z-30',
          sidebarCollapse ? 'ltr:rotate-180' : 'rtl:rotate-180',
        )}
      >
        <ChevronFirst className="size-4!" />
      </Button>
    </div>
  );
}
