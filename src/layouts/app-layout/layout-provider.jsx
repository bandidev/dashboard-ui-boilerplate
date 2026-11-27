import { useMemo, useState } from 'react';
import { NAVIGATION_MENU, siteConfig } from '@/config';
import { LayoutContext } from './layout-context';

export function LayoutProvider({
  children,
  config = siteConfig,
  navigation = NAVIGATION_MENU,
  defaultSidebarCollapse = false,
  defaultSidebarTheme = 'light',
}) {
  const [sidebarCollapse, setSidebarCollapse] = useState(
    defaultSidebarCollapse,
  );
  const [sidebarTheme, setSidebarTheme] = useState(defaultSidebarTheme);

  const value = useMemo(
    () => ({
      sidebarCollapse,
      setSidebarCollapse,
      sidebarTheme,
      setSidebarTheme,
      config,
      navigation,
    }),
    [sidebarCollapse, sidebarTheme, config, navigation],
  );

  return (
    <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>
  );
}
