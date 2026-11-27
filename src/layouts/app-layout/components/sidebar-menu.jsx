import { useCallback, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { usePermission } from '@/providers/auth';
import {
  AccordionMenu,
  AccordionMenuGroup,
  AccordionMenuItem,
  AccordionMenuLabel,
  AccordionMenuSub,
  AccordionMenuSubContent,
  AccordionMenuSubTrigger,
} from '@/components/ui/accordion-menu';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLayout } from '../use-layout';

const EMPTY_PATHS = [];

/**
 * Recursively filters menu items based on optional `roles` / `permissions` metadata,
 * automatically hiding orphan section headings whose items are all hidden.
 */
function filterMenuByAccess(items, hasRole, hasPermission) {
  const canAccessItem = (item) => {
    const roleOk = item.roles ? hasRole(item.roles, { mode: item.accessMode }) : true;
    const permOk = item.permissions
      ? hasPermission(item.permissions, { mode: item.accessMode })
      : true;
    return roleOk && permOk;
  };

  const filtered = [];
  for (const item of items || []) {
    if (item.heading) {
      filtered.push(item);
      continue;
    }
    if (!canAccessItem(item)) continue;

    if (Array.isArray(item.children)) {
      const visibleChildren = filterMenuByAccess(
        item.children,
        hasRole,
        hasPermission,
      );
      if (visibleChildren.length === 0) continue;
      filtered.push({ ...item, children: visibleChildren });
    } else {
      filtered.push(item);
    }
  }

  // Strip headings that have no visible items following them before the next heading
  return filtered.filter((item, index, list) => {
    if (!item.heading) return true;
    const next = list[index + 1];
    return Boolean(next && !next.heading);
  });
}

export function SidebarMenu({ items: customItems }) {
  const { pathname } = useLocation();
  const { navigation, config } = useLayout();
  const { hasRole, hasPermission } = usePermission();
  const rawMenuItems = customItems || navigation;
  const excludePaths = config.rootExcludePaths ?? EMPTY_PATHS;

  const menuItems = useMemo(
    () => filterMenuByAccess(rawMenuItems, hasRole, hasPermission),
    [rawMenuItems, hasRole, hasPermission],
  );

  const matchPath = useCallback(
    (path) => {
      if (path === pathname) return true;
      if (excludePaths.includes(path)) return false;
      if (path.length > 1) {
        const prefix = `${path}/`;
        return pathname.startsWith(prefix) || pathname === path;
      }
      return false;
    },
    [pathname, excludePaths],
  );

  const classNames = {
    root: 'lg:ps-1 space-y-3',
    group: 'gap-px',
    label:
      'uppercase text-xs font-medium text-muted-foreground/70 pt-2.25 pb-px',
    separator: '',
    item: 'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
    sub: '',
    subTrigger:
      'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
    subContent: 'py-0',
    indicator: '',
  };

  const buildMenuItemChildren = (items, level = 0) => {
    return items.map((item, index) => {
      const stableKey = item.path || `${item.title}-${level}-${index}`;
      if (item.disabled) {
        return (
          <AccordionMenuItem
            key={stableKey}
            value={`disabled-child-${stableKey}`}
            className="text-[13px] pointer-events-none text-muted-foreground/60"
          >
            <span data-slot="accordion-menu-title">{item.title}</span>
            <Badge
              variant="secondary"
              size="sm"
              className="ms-auto text-muted-foreground font-normal"
            >
              {item.badge || 'Soon'}
            </Badge>
          </AccordionMenuItem>
        );
      }
      if (item.children) {
        return (
          <AccordionMenuSub
            key={stableKey}
            value={item.path || `child-${stableKey}`}
          >
            <AccordionMenuSubTrigger className="text-[13px]">
              {item.title}
            </AccordionMenuSubTrigger>
            <AccordionMenuSubContent
              type="single"
              collapsible
              parentValue={item.path || `child-${stableKey}`}
              className={cn('ps-4', !item.collapse && 'relative')}
            >
              <AccordionMenuGroup>
                {buildMenuItemChildren(
                  item.children,
                  item.collapse ? level : level + 1,
                )}
              </AccordionMenuGroup>
            </AccordionMenuSubContent>
          </AccordionMenuSub>
        );
      }
      return (
        <AccordionMenuItem
          key={stableKey}
          value={item.path || ''}
          className="text-[13px]"
        >
          <Link to={item.path || '#'}>{item.title}</Link>
        </AccordionMenuItem>
      );
    });
  };

  const buildMenuItemRoot = (item, index) => {
    const stableKey = item.path || `${item.title}-${index}`;
    if (item.children) {
      return (
        <AccordionMenuSub
          key={stableKey}
          value={item.path || `root-${stableKey}`}
        >
          <AccordionMenuSubTrigger className="text-sm font-medium">
            {item.icon && <item.icon data-slot="accordion-menu-icon" />}
            <span data-slot="accordion-menu-title">{item.title}</span>
          </AccordionMenuSubTrigger>
          <AccordionMenuSubContent
            type="single"
            collapsible
            parentValue={item.path || `root-${stableKey}`}
            className="ps-6"
          >
            <AccordionMenuGroup>
              {buildMenuItemChildren(item.children, 1)}
            </AccordionMenuGroup>
          </AccordionMenuSubContent>
        </AccordionMenuSub>
      );
    }

    return (
      <AccordionMenuItem
        key={stableKey}
        value={item.path || ''}
        className="text-sm font-medium"
      >
        <Link
          to={item.path || '#'}
          className="flex items-center justify-start grow gap-2"
        >
          {item.icon && <item.icon data-slot="accordion-menu-icon" />}
          <span data-slot="accordion-menu-title">{item.title}</span>
        </Link>
      </AccordionMenuItem>
    );
  };

  const buildMenu = (items) => {
    return items.map((item, index) => {
      if (item.heading) {
        return (
          <AccordionMenuLabel key={`heading-${item.heading}-${index}`}>
            {item.heading}
          </AccordionMenuLabel>
        );
      }
      if (item.disabled) {
        return (
          <AccordionMenuItem
            key={`disabled-${item.title}-${index}`}
            value={`disabled-${item.title}-${index}`}
            className="text-sm font-medium pointer-events-none text-muted-foreground/60"
          >
            {item.icon && <item.icon data-slot="accordion-menu-icon" />}
            <span data-slot="accordion-menu-title">{item.title}</span>
            <Badge
              variant="secondary"
              size="sm"
              className="ms-auto text-muted-foreground font-normal"
            >
              {item.badge || 'Soon'}
            </Badge>
          </AccordionMenuItem>
        );
      }
      return buildMenuItemRoot(item, index);
    });
  };

  return (
    <ScrollArea className="flex grow shrink-0 py-5 px-5 lg:h-[calc(100vh-var(--header-height))]">
      <AccordionMenu
        selectedValue={pathname}
        matchPath={matchPath}
        type="single"
        collapsible
        classNames={classNames}
      >
        {buildMenu(menuItems)}
      </AccordionMenu>
    </ScrollArea>
  );
}
