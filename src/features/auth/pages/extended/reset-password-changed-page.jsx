import { Link, useLocation } from 'react-router-dom';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';

export function ResetPasswordChangedPage() {
  const { pathname } = useLocation();
  const isClassic = pathname.includes('/auth/classic');
  const authBase = isClassic ? '/auth/classic' : '/auth';

  return (
    <div className="px-4 py-8">
      <div className="flex justify-center mb-5">
        <img
          src={toAbsoluteUrl('/media/illustrations/32.svg')}
          className="dark:hidden max-h-[180px]"
          alt="Password changed"
        />
        <img
          src={toAbsoluteUrl('/media/illustrations/32-dark.svg')}
          className="hidden dark:block max-h-[180px]"
          alt="Password changed"
        />
      </div>

      <h3 className="text-lg font-medium text-mono text-center mb-4">
        Your password is changed
      </h3>

      <div className="text-sm text-center text-secondary-foreground mb-7.5">
        Your password has been successfully updated. Your account&apos;s
        security is our priority.
      </div>

      <Button asChild className="w-full">
        <Link to={`${authBase}/signin`}>Sign in</Link>
      </Button>
    </div>
  );
}
