import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useIsMobile } from '@/hooks/use-mobile';
import { useLayout } from '../use-layout';
import { Breadcrumb } from './breadcrumb';
import { Footer } from './footer';
import { Header } from './header';
import { Sidebar } from './sidebar';

export function Main({ headerProps, topBanner }) {
  const isMobile = useIsMobile();
  const { sidebarCollapse, config } = useLayout();
  const { pathname } = useLocation();

  useEffect(() => {
    if (config.name) {
      document.title = config.name;
    }
  }, [config.name]);

  useEffect(() => {
    const bodyClass = document.body.classList;
    if (sidebarCollapse) {
      bodyClass.add('sidebar-collapse');
    } else {
      bodyClass.remove('sidebar-collapse');
    }
  }, [sidebarCollapse]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  useEffect(() => {
    const bodyClass = document.body.classList;

    bodyClass.add('app-shell');
    bodyClass.add('sidebar-fixed');
    bodyClass.add('header-fixed');

    const timer = setTimeout(() => {
      bodyClass.add('layout-initialized');
    }, 1000);

    return () => {
      bodyClass.remove('app-shell');
      bodyClass.remove('sidebar-fixed');
      bodyClass.remove('sidebar-collapse');
      bodyClass.remove('header-fixed');
      bodyClass.remove('layout-initialized');
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      {!isMobile && <Sidebar />}

      <div className="wrapper flex grow flex-col min-w-0 lg:[&_.container-fluid]:px-10">
        <Header {...headerProps} />

        <main className="grow pt-2.5 lg:pt-5" role="content">
          {!isMobile && topBanner}
          {isMobile && <Breadcrumb />}
          {isMobile && topBanner}
          <Outlet />
        </main>

        <Footer />
      </div>
    </>
  );
}
