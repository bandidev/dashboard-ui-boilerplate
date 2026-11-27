import { ErrorBoundary } from '@/components/feedback';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppInfoProvider } from '@/providers/app-info-provider';
import { AuthProvider } from '@/providers/auth';
import { QueryProvider } from '@/providers/query-provider';
import { ThemeProvider } from '@/providers/theme-provider';
import { WorkspaceProvider } from '@/providers/workspace-context';

export function AppProviders({ children }) {
  return (
    <ErrorBoundary>
      <QueryProvider>
        <ThemeProvider defaultTheme="light" storageKey="app-theme">
          <AppInfoProvider>
            <AuthProvider>
              <WorkspaceProvider>
                <TooltipProvider delayDuration={150}>
                  {children}
                  <Toaster />
                </TooltipProvider>
              </WorkspaceProvider>
            </AuthProvider>
          </AppInfoProvider>
        </ThemeProvider>
      </QueryProvider>
    </ErrorBoundary>
  );
}
