import { Link, useLocation } from 'react-router-dom';
import { siteConfig } from '@/config';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';

export function CheckEmailPage() {
  const { pathname } = useLocation();
  const isClassic = pathname.includes('/auth/classic');
  const authBase = isClassic ? '/auth/classic' : '/auth';

  return (
    <div className="px-2 py-4">
      <div className="flex justify-center py-6">
        <img
          src={toAbsoluteUrl('/media/illustrations/30.svg')}
          className="dark:hidden max-h-[130px]"
          alt="Check email"
        />
        <img
          src={toAbsoluteUrl('/media/illustrations/30-dark.svg')}
          className="hidden dark:block max-h-[130px]"
          alt="Check email"
        />
      </div>

      <h3 className="text-lg font-medium text-mono text-center mb-3">
        Check your email
      </h3>

      <div className="text-sm text-center text-secondary-foreground mb-7.5">
        Please click the link sent to your email&nbsp;
        <a
          href="#"
          onClick={(e) => e.preventDefault()}
          className="text-sm text-mono font-medium hover:text-primary"
        >
          bob@kt.com
        </a>
        <br />
        to verify your account. Thank you
      </div>

      <div className="flex justify-center mb-5">
        <Button asChild className="w-full">
          <Link to={siteConfig.homePath}>Back to Home</Link>
        </Button>
      </div>

      <div className="flex items-center justify-center gap-1 text-sm">
        <span className="text-secondary-foreground">
          Didn&apos;t receive an email?
        </span>
        <Link
          to={`${authBase}/signin`}
          className="font-semibold text-foreground hover:text-primary"
        >
          Resend
        </Link>
      </div>
    </div>
  );
}
