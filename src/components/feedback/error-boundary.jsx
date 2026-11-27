import React from 'react';
import { RotateCcw } from 'lucide-react';
import { env } from '@/config/env';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Hook for external telemetry (Sentry, Datadog, Laravel log endpoint, etc.)
    if (typeof this.props.onError === 'function') {
      this.props.onError(error, errorInfo);
    } else if (env.isDev) {
      console.error('[ErrorBoundary]', error, errorInfo);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      const displayMessage = env.isProd
        ? 'Terjadi kesalahan tak terduga saat memuat halaman. Silakan coba lagi atau muat ulang.'
        : this.state.error?.message ||
          'An unexpected error occurred while rendering this page.';

      return (
        <div className="flex flex-col items-center justify-center min-h-screen w-full px-5 bg-background">
          <div className="mb-10">
            <img
              src={toAbsoluteUrl('/media/illustrations/20.svg')}
              className="dark:hidden max-h-[160px]"
              alt="Error illustration"
            />
            <img
              src={toAbsoluteUrl('/media/illustrations/20-dark.svg')}
              className="hidden dark:block max-h-[160px]"
              alt="Error illustration"
            />
          </div>

          <Badge variant="destructive" appearance="outline" className="mb-3">
            500 Error
          </Badge>

          <h3 className="text-2xl font-semibold text-mono text-center mb-2">
            Internal Server Error
          </h3>

          <div className="text-base text-center text-secondary-foreground max-w-md mb-8">
            {displayMessage}
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="outline" onClick={this.handleReset}>
              <RotateCcw className="size-4" />
              Try again
            </Button>
            <Button onClick={() => window.location.reload()}>
              Reload page
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
