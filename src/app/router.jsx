import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { siteConfig } from '@/config';
import { ScreenLoader } from '@/components/feedback';

const AuthFeature = lazy(() => import('@/features/auth'));
const BlueprintFeature = lazy(() => import('@/features/blueprint'));
const EnterpriseAppShell = lazy(() => import('@/layouts/enterprise-shell'));
const ErrorFeature = lazy(() => import('@/features/errors'));
const SimpegFeature = lazy(() => import('@/features/simpeg'));
const StoreInventoryFeature = lazy(() => import('@/features/store-inventory'));

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<ScreenLoader />}>
        <Routes>
          <Route
            path="/"
            element={<Navigate to={siteConfig.homePath} replace />}
          />
          <Route path="/auth/*" element={<AuthFeature />} />
          <Route path="/error/*" element={<ErrorFeature />} />
          <Route element={<EnterpriseAppShell />}>
            <Route path="/blueprint/*" element={<BlueprintFeature />} />
            <Route path="/simpeg/*" element={<SimpegFeature />} />
          </Route>
          <Route path="/store-inventory/*" element={<StoreInventoryFeature />} />
          <Route path="*" element={<Navigate to="/error/404" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
