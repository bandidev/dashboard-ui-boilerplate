import { Link, Outlet } from 'react-router-dom';
import { siteConfig } from '@/config';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Card, CardContent } from '@/components/ui/card';
import { useAppInfo } from '@/providers/app-info-provider';

/**
 * Ported verbatim from `metronic-950/vite/src/auth/layouts/classic.tsx`,
 * wired with live branding from `useAppInfo()`.
 */
export function ClassicAuthLayout({ config = siteConfig }) {
  const { appInfo } = useAppInfo();
  const logoSrc =
    appInfo?.logo_mini_url || config.logo?.mini || '/media/app/mini-logo.svg';
  const resolvedLogo =
    logoSrc.startsWith('/uploads/') || /^https?:\/\//i.test(logoSrc)
      ? logoSrc
      : toAbsoluteUrl(logoSrc);

  return (
    <div className="flex flex-col items-center justify-center grow min-h-screen w-full bg-center bg-no-repeat auth-classic-bg p-6">
      <div className="m-5">
        <Link to={config.homePath || '/'}>
          <img
            src={resolvedLogo}
            className="h-[35px] max-w-none"
            alt={appInfo?.app_short_name || config.shortName || ''}
          />
        </Link>
      </div>
      <Card className="w-full max-w-[400px]">
        <CardContent className="p-6">
          <Outlet />
        </CardContent>
      </Card>
    </div>
  );
}
