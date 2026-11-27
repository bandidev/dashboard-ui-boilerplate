import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, LayoutGrid, Menu, MessageCircleMore } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useScrollPosition } from '@/hooks/use-scroll-position';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useLayout } from '../use-layout';
import { AppsDropdownMenu } from '../widgets/apps-dropdown-menu';
import { ChatSheet } from '../widgets/chat-sheet';
import { NotificationsSheet } from '../widgets/notifications-sheet';
import { UserDropdownMenu } from '../widgets/user-dropdown-menu';
import { Breadcrumb } from './breadcrumb';
import { SearchBar } from './search-bar';
import { SidebarMenu } from './sidebar-menu';

export function Header({
  searchProps,
  notificationsProps,
  chatProps,
  appsProps,
  userProps,
  extraActions,
} = {}) {
  const [openPath, setOpenPath] = useState(null);

  const { config } = useLayout();
  const { pathname } = useLocation();
  const mobileMode = useIsMobile();

  const isSidebarSheetOpen = openPath === pathname;
  const setIsSidebarSheetOpen = (open) => setOpenPath(open ? pathname : null);

  const scrollPosition = useScrollPosition();
  const headerSticky = scrollPosition > 0;

  const topbar = config.topbar || {};
  const search = config.search || {};

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-transparent bg-background end-0 pe-[var(--removed-body-scroll-bar-size,0px)]',
        headerSticky && 'border-b border-border',
      )}
    >
      <div className="container-fluid flex justify-between items-stretch lg:gap-4">
        {/* Mobile Logo & Menu */}
        <div className="flex lg:hidden items-center gap-2.5">
          <Link to={config.homePath || '/'} className="shrink-0">
            <img
              src={toAbsoluteUrl(config.logo?.mini || '/media/app/mini-logo.svg')}
              className="h-[25px] w-full"
              alt="mini-logo"
            />
          </Link>
          <div className="flex items-center">
            {mobileMode && (
              <Sheet
                open={isSidebarSheetOpen}
                onOpenChange={setIsSidebarSheetOpen}
              >
                <SheetTrigger asChild>
                  <Button variant="ghost" mode="icon" aria-label="Open menu">
                    <Menu className="text-muted-foreground/70" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  className="p-0 gap-0 w-[275px]"
                  side="left"
                  close={false}
                >
                  <SheetHeader className="p-0 space-y-0" />
                  <SheetBody className="p-0 overflow-y-auto">
                    <SidebarMenu />
                  </SheetBody>
                </SheetContent>
              </Sheet>
            )}
          </div>
        </div>

        {/* Desktop Breadcrumb */}
        {!mobileMode && <Breadcrumb />}

        {/* Topbar actions */}
        <div className="flex items-center gap-3">
          {search.enabled !== false && (
            <SearchBar
              placeholder={search.placeholder}
              shortcut={search.shortcut}
              {...searchProps}
            />
          )}

          {extraActions}

          {topbar.notifications !== false && (
            <NotificationsSheet
              routes={config.routes}
              {...notificationsProps}
              trigger={
                <Button
                  variant="ghost"
                  mode="icon"
                  shape="circle"
                  aria-label="Notifications"
                  className="size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
                >
                  <Bell className="size-4.5!" />
                </Button>
              }
            />
          )}

          {topbar.chat !== false && (
            <ChatSheet
              routes={config.routes}
              {...chatProps}
              trigger={
                <Button
                  variant="ghost"
                  mode="icon"
                  shape="circle"
                  aria-label="Chat"
                  className="size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
                >
                  <MessageCircleMore className="size-4.5!" />
                </Button>
              }
            />
          )}

          {topbar.apps !== false && (
            <AppsDropdownMenu
              footerPath={config.routes?.apps}
              {...appsProps}
              trigger={
                <Button
                  variant="ghost"
                  mode="icon"
                  shape="circle"
                  aria-label="Apps"
                  className="size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
                >
                  <LayoutGrid className="size-4.5!" />
                </Button>
              }
            />
          )}

          {topbar.userMenu !== false && (
            <UserDropdownMenu routes={config.routes} {...userProps} />
          )}
        </div>
      </div>
    </header>
  );
}
