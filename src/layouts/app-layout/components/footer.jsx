import { useLayout } from '../use-layout';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  const { config } = useLayout();
  const footer = config.footer || {};
  const links = footer.links || [];

  return (
    <footer className="footer">
      <div className="container-fluid">
        <div className="flex flex-col md:flex-row justify-center md:justify-between items-center gap-3 py-5">
          <div className="flex order-2 md:order-1 gap-2 font-normal text-sm">
            <span className="text-muted-foreground">{CURRENT_YEAR} &copy;</span>
            <a
              href={footer.copyrightUrl || '#'}
              target="_blank"
              rel="noreferrer"
              className="text-secondary-foreground hover:text-primary"
            >
              {footer.copyrightOwner || config.shortName}
            </a>
          </div>
          {links.length > 0 && (
            <nav className="flex order-1 md:order-2 gap-4 font-normal text-sm text-muted-foreground">
              {links.map((link) => (
                <a
                  key={link.label}
                  href={link.href || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-primary"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          )}
        </div>
      </div>
    </footer>
  );
}
