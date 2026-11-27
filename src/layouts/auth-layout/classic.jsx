import { Link, Outlet } from 'react-router-dom';
import { siteConfig } from '@/config';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Card, CardContent } from '@/components/ui/card';

export function ClassicAuthLayout({ config = siteConfig }) {
  return (
    <div className="flex flex-col items-center justify-center grow min-h-screen w-full bg-center bg-no-repeat auth-classic-bg p-6">
      <div className="m-5">
        <Link to={config.homePath || '/'}>
          <img
            src={toAbsoluteUrl(config.logo?.mini || '/media/app/mini-logo.svg')}
            className="h-[35px] max-w-none"
            alt={config.shortName}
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
