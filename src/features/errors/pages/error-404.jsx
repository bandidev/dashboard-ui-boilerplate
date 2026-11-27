import { Link } from 'react-router-dom';
import { siteConfig } from '@/config';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function Error404({ homePath = siteConfig.homePath }) {
  return (
    <>
      <div className="mb-10">
        <img
          src={toAbsoluteUrl('/media/illustrations/19.svg')}
          className="dark:hidden max-h-[160px]"
          alt="404 illustration"
        />
        <img
          src={toAbsoluteUrl('/media/illustrations/19-dark.svg')}
          className="hidden dark:block max-h-[160px]"
          alt="404 illustration"
        />
      </div>

      <Badge variant="primary" appearance="outline" className="mb-3">
        404 Error
      </Badge>

      <h3 className="text-2xl font-semibold text-mono text-center mb-2">
        We have lost this page
      </h3>

      <div className="text-base text-center text-secondary-foreground mb-10">
        The requested page is missing. Check the URL or&nbsp;
        <Link
          to={homePath}
          className="text-primary font-medium hover:underline"
        >
          Return Home
        </Link>
        .
      </div>

      <Button asChild>
        <Link to={homePath}>Back to Home</Link>
      </Button>
    </>
  );
}
