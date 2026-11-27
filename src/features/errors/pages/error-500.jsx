import { Link } from 'react-router-dom';
import { siteConfig } from '@/config';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function Error500({ homePath = siteConfig.homePath }) {
  const supportHref =
    siteConfig.supportUrl ||
    siteConfig.footer?.links?.find((item) => item.label === 'Support')?.href ||
    '#';

  return (
    <>
      <div className="mb-10">
        <img
          src={toAbsoluteUrl('/media/illustrations/20.svg')}
          className="dark:hidden max-h-[160px]"
          alt="500 illustration"
        />
        <img
          src={toAbsoluteUrl('/media/illustrations/20-dark.svg')}
          className="hidden dark:block max-h-[160px]"
          alt="500 illustration"
        />
      </div>

      <Badge variant="destructive" appearance="outline" className="mb-3">
        500 Error
      </Badge>

      <h3 className="text-2xl font-semibold text-mono text-center mb-2">
        Internal Server Error
      </h3>

      <div className="text-base text-center text-secondary-foreground mb-10">
        Server error occurred. Please try again later or&nbsp;
        <a
          href={supportHref}
          target={supportHref.startsWith('http') ? '_blank' : undefined}
          rel={supportHref.startsWith('http') ? 'noreferrer' : undefined}
          className="text-primary font-medium hover:underline"
        >
          Contact Support
        </a>
        &nbsp;for assistance.
      </div>

      <Button asChild>
        <Link to={homePath}>Back to Home</Link>
      </Button>
    </>
  );
}
