import { Link, Outlet } from 'react-router-dom';
import { siteConfig } from '@/config';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Card, CardContent } from '@/components/ui/card';
import { useAppInfo } from '@/providers/app-info-provider';

export function BrandedAuthLayout({ config = siteConfig }) {
  const { appInfo } = useAppInfo();
  const brand = config.auth || {};
  const logoSrc = appInfo?.logo_mini_url || config.logo?.mini || '/media/app/mini-logo.svg';
  const headline = appInfo?.auth_headline || brand.headline || 'Secure Dashboard Access';
  const description = appInfo?.auth_description;
  const appName = appInfo?.app_short_name || config.shortName;

  return (
    <div className="grid lg:grid-cols-2 grow min-h-screen w-full">
      <div className="flex justify-center items-center p-8 lg:p-10 order-2 lg:order-1">
        <Card className="w-full max-w-[400px]">
          <CardContent className="p-6">
            <Outlet />
          </CardContent>
        </Card>
      </div>

      <div className="lg:rounded-xl lg:border lg:border-border lg:m-5 order-1 lg:order-2 bg-top xxl:bg-center xl:bg-cover bg-no-repeat auth-branded-bg">
        <div className="flex flex-col p-8 lg:p-16 gap-4">
          <Link to={config.homePath || '/'}>
            <img
              src={logoSrc.startsWith('/uploads/') ? logoSrc : toAbsoluteUrl(logoSrc)}
              className="h-[28px] max-w-none"
              alt={appName}
            />
          </Link>

          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-semibold text-mono">{headline}</h3>
            <div className="text-base font-medium text-secondary-foreground">
              {description || (
                <>
                  A robust authentication gateway ensuring
                  <br /> secure&nbsp;
                  <span className="text-mono font-semibold">
                    efficient user access
                  </span>
                  &nbsp;to the {appName}
                  <br /> Dashboard interface.
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
