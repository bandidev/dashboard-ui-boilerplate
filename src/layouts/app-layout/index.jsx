import { LayoutProvider } from './layout-provider';
import { Main } from './components/main';

export function AppLayout({
  config,
  navigation,
  defaultSidebarCollapse,
  defaultSidebarTheme,
  headerProps,
  topBanner,
}) {
  return (
    <LayoutProvider
      config={config}
      navigation={navigation}
      defaultSidebarCollapse={defaultSidebarCollapse}
      defaultSidebarTheme={defaultSidebarTheme}
    >
      <Main headerProps={headerProps} topBanner={topBanner} />
    </LayoutProvider>
  );
}
